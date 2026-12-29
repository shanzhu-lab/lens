# lens

[![CI](https://github.com/shanzhu-lab/lens/actions/workflows/ci.yml/badge.svg)](https://github.com/shanzhu-lab/lens/actions/workflows/ci.yml)
[![Website](https://img.shields.io/badge/website-shanzhu.de/lens-blue)](https://shanzhu.de/lens/)

[Shanzhu Lens](https://shanzhu.de/lens/) is a web app for the phone that reads the Chinese text in a photo and explains its words and characters. The text is recognized on the phone, so no picture leaves it, and once installed the app works offline. It is for learners of Chinese, and shows the work of [Andreas Guder 顾安达](https://blogs.fu-berlin.de/andreasguder-hanzi/2000-schriftzeichen-etymographien/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Contents

- **Start**: opens with a few words to try, and arrows that explain the buttons.
- **Camera**: takes a picture or opens one from the photo library, and marks the words in it. A word is tapped, and any run of characters is painted over with a finger.
- **Text**: takes typed or pasted text instead of a picture, or the text of a picture to correct it. The sentence that is written is selected, and so is any run of characters a finger is dragged over.
- **Word**: shows the entries of the chosen word in HanDeDict, in German, and CC-CEDICT, in English. A word in an example, or one that an entry refers to, leads to its own entries.
- **Sentence**: marks the parts of every sentence in a text, of one that is painted over in a picture, and of the examples of a word, such as the subject and object. They are found by rules and are sometimes wrong.
- **Character**: shows Guder's explanation of the chosen character in German, and its parts, colored by their role.
- **Offline**: stores the app, the models and the data on the phone.

## Usage

Open [shanzhu.de/lens](https://shanzhu.de/lens/) in the browser of the phone and add it to the Home Screen. It is developed for Safari on the iPhone. The first start asks before it downloads the models and dictionaries, about 46 MB, and opens once they are loaded. They are then stored on the phone, and later starts read them from there.

It is built from these datasets:

| Dataset                                                                 | Pinned by             |
| ----------------------------------------------------------------------- | --------------------- |
| [chars-guder](https://github.com/shanzhu-lab/chars-guder)               | `vendor/chars-guder/` |
| [chars-makemeahanzi](https://github.com/shanzhu-lab/chars-makemeahanzi) | `flake.lock`          |
| [dict-handedict](https://github.com/shanzhu-lab/dict-handedict)         | `flake.lock`          |
| [dict-cedict](https://github.com/shanzhu-lab/dict-cedict)               | `flake.lock`          |

The text is recognized by [PP-OCRv6](https://huggingface.co/snowfluke/ppu-paddle-ocr-models), whose models are pinned in `flake.lock` too. The parts of a sentence are marked by [sentence-roles](https://github.com/shanzhu-lab/sentence-roles), which is pinned there as well.

## Development

```sh
nix develop            # the dev shell, or `direnv allow` once
npm run assets         # collect the models and data in static/
npm run dev            # the app at https://localhost:5173/lens/
npm run test           # the tests
npm run build          # the site in dist/
npm run preview        # serve dist/
nix flake check        # the checks of the flake
nix fmt                # format every file
prek install           # run the hooks before every commit
prek run --all-files   # run them by hand
```

## License

The code is under [MIT](LICENSE-MIT) or [Apache-2.0](LICENSE-APACHE), at your option. The data and the models keep the license of their source and are not under the license of the code, and the help of the app names each of them. The icons and the artwork are under [CC BY-SA 4.0](LICENSES/CC-BY-SA-4.0.txt). [`REUSE.toml`](REUSE.toml) states the license of every file.
