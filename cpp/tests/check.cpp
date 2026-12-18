#include "../include/wedge_cull.hpp"
#include <iostream>
#include <random>
using namespace wedge;
int main(){
 auto g=WedgeGeometry::make_rectangular(0,0,10,2);
 // First panel x <= 3, second panel x <= 8. Hits at x = 2 and 6.
 g.edges.push_back({1,0,3,1});
 Vec3 a{0,0,0},b{8,8,0};
 std::cout<<"parallel masks: scan="<<validate_scan(g,a,b,2)<<" fast="<<validate_upper_early(g,a,b,2)<<"\n";
 if(!validate_scan(g,a,b,2)||!validate_upper_early(g,a,b,2))return 1;
 g.edges.push_back({1,0,1,2});
 if(validate_upper_early(g,a,b,1)!=validate_scan(g,a,b,1))return 2;
 std::mt19937 rng(39);
 std::uniform_real_distribution<double> u(0,1);
 int runs=0;
 for(double d:{0.,.04,.17,.4}){
  auto h=WedgeGeometry::make_rectangular(d,1,9,2);
  WedgeGeometry::add_polygon_edges(h.edges,{{2,-2},{8,-2},{7,2},{2,2}},2);
  for(int i=0;i<5000;i++){
   int k=1+rng()%(d==0?64:std::min(64,int(3.1/d)));
   double r=1+8*u(rng),q=1+8*u(rng),alpha=d*(.05+.90*u(rng)),beta=d*(.05+.90*u(rng));
   Vec3 A{r*std::cos(alpha),r*std::sin(alpha),6*u(rng)-3};
   Vec3 B{q*std::cos(beta),q*std::sin(beta),6*u(rng)-3};
   auto v=d?unfold_wedge(B,k,d,0):Vec3{q,-4.*k,B.z};
   auto expected=validate_scan(h,A,v,k);
   for(bool lower:{false,true}){
    if(expected!=validate_upper_early(h,A,v,k,nullptr,lower))return 3;
    runs++;
   }
  }
 }
 std::cout<<runs<<" comparisons passed\n";
}
