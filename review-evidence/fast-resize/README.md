# fastResize correctness comparisons

The images are generated from synthetic inputs using the native release builds of upstream main, the alpha-weighting fix and the Cover-centering fix. Each fix is built directly on main with the same Cargo.lock.

Use Node 24, Python 3 with Pillow, and DejaVu Sans installed. Save the three Linux release addons as before.node, alpha.node and cover.node in this directory.

```sh
python3 render.py inputs .
node generate.cjs ./before.node ./alpha.node ./cover.node .
python3 render.py output .
node parity.cjs ./before.node ./alpha.node ./cover.node
```

The alpha reference accumulates straight RGB weighted by source alpha in each 4 × 4 box and rounds the quotient and mean alpha to 8 bits. Colors are shown composited on light and dark backgrounds. 8-bit alpha quantization during resampling can still lead to large straight-RGB errors near zero alpha.

For Cover, the reference is an integer crop centered geometrically in each source, with the expected bounds outlined on the input. The two outputs have 300 × 300 pixels.
