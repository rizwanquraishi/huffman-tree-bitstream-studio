# Huffman Tree & Bitstream Studio

An interactive Huffman coding visualizer. Enter text to build a character frequency table and binary Huffman tree, inspect prefix-free codes, encode a message, and decode a bitstream.

## Features

- Sample text presets and custom UTF-8 input with live updates
- Character frequency table and SVG Huffman tree
- Character code lookup with code lengths
- Encoded bitstream with optional 8-bit grouping
- Decoder with invalid and incomplete code validation
- Original size, compressed size, space saved, and average code length statistics

## Controls

1. Choose a sample preset or enter text in the source field. The frequency table, tree, codes, and bitstream update as you type.
2. Select **Build Huffman tree** to rebuild the current message on demand.
3. Use **Group in 8s** to change the bitstream display, or **Copy bits** to copy the raw bit sequence.
4. Edit the Decoder field to test a binary stream. Spaces and line breaks are ignored.
5. Open the **?** guide button for a quick explanation of the algorithm.

## GitHub Pages

Upload `index.html`, `style.css`, `script.js`, and `README.md` to the root of a GitHub repository. In the repository, open **Settings → Pages**, select **Deploy from a branch**, choose the `main` branch and the `/ (root)` folder, then save.

The size comparison uses encoded payload bits and does not include the storage overhead for the tree or code table.

The site uses relative file paths and runs without a build step, framework, or backend.
