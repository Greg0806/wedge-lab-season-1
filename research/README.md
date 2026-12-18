# Research snapshot

[Manuscript 38.0](paper/reflection_38.pdf) is an unreviewed draft. Rebuild with two passes of pdflatex on reflection_38.tex in paper/. The archive names in the draft refer to the original experiments. This snapshot includes selected aggregate CSVs and code, not the full raw archives.

Install numpy and mpmath in a Python 3.12 virtual environment. From checks/ run python check37.py with assertions enabled to repeat the rational identities, support queries and interval tests. The accompanying benchmark_v35.py contains the original embedded label set and source. Running the benchmark itself is optional. It needs a compatible NVIDIA GPU and CuPy for timing. On Linux use python benchmark_v35.py --cpu with g++ for a smaller correctness check. Outputs are written next to the script. Do not commit machine-specific outputs by default.

The main R35 comparison was a 0.16% saving of Delta over Compact, with a paired resampling interval crossing zero. The R32 8.48x result refers to a single 4% retry mixture. Neither describes frame rate. In data/totals.csv positive savings are percentages relative to Compact. In data/scenes.csv vs_* compares Delta against each named baseline.
