{
  description = "Shanzhu Lens reads Chinese text in a photo and explains its words and characters";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    treefmt-nix = {
      url = "github:numtide/treefmt-nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };
    dict-handedict = {
      url = "github:shanzhu-lab/dict-handedict";
      inputs = {
        nixpkgs.follows = "nixpkgs";
        treefmt-nix.follows = "treefmt-nix";
      };
    };
    dict-cedict = {
      url = "github:shanzhu-lab/dict-cedict";
      inputs = {
        nixpkgs.follows = "nixpkgs";
        treefmt-nix.follows = "treefmt-nix";
      };
    };
    chars-guder = {
      url = "github:shanzhu-lab/chars-guder";
      inputs = {
        nixpkgs.follows = "nixpkgs";
        treefmt-nix.follows = "treefmt-nix";
        chars-makemeahanzi.follows = "chars-makemeahanzi";
      };
    };
    chars-makemeahanzi = {
      url = "github:shanzhu-lab/chars-makemeahanzi";
      inputs = {
        nixpkgs.follows = "nixpkgs";
        treefmt-nix.follows = "treefmt-nix";
      };
    };
    sentence-roles = {
      url = "github:shanzhu-lab/sentence-roles";
      inputs = {
        nixpkgs.follows = "nixpkgs";
        treefmt-nix.follows = "treefmt-nix";
      };
    };
    detection-small = {
      url = "https://huggingface.co/snowfluke/ppu-paddle-ocr-models/resolve/b703cc4d45acb2fd6efa0f1de1abc2c6d2938730/detection/PP-OCRv6_small_det.onnx";
      flake = false;
    };
    recognition-small = {
      url = "https://huggingface.co/snowfluke/ppu-paddle-ocr-models/resolve/b703cc4d45acb2fd6efa0f1de1abc2c6d2938730/recognition/PP-OCRv6_small_rec.onnx";
      flake = false;
    };
    characters-small = {
      url = "https://huggingface.co/snowfluke/ppu-paddle-ocr-models/resolve/b703cc4d45acb2fd6efa0f1de1abc2c6d2938730/recognition/ppocrv6_dict.txt";
      flake = false;
    };
    detection-tiny = {
      url = "https://huggingface.co/snowfluke/ppu-paddle-ocr-models/resolve/b703cc4d45acb2fd6efa0f1de1abc2c6d2938730/detection/PP-OCRv6_tiny_det.onnx";
      flake = false;
    };
    recognition-tiny = {
      url = "https://huggingface.co/snowfluke/ppu-paddle-ocr-models/resolve/b703cc4d45acb2fd6efa0f1de1abc2c6d2938730/recognition/PP-OCRv6_tiny_rec.onnx";
      flake = false;
    };
    characters-tiny = {
      url = "https://huggingface.co/snowfluke/ppu-paddle-ocr-models/resolve/b703cc4d45acb2fd6efa0f1de1abc2c6d2938730/recognition/ppocrv6_tiny_dict.txt";
      flake = false;
    };
  };

  outputs =
    {
      self,
      nixpkgs,
      treefmt-nix,
      ...
    }@inputs:
    let
      inherit (nixpkgs) lib;
      forAllSystems =
        f:
        lib.genAttrs [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ] (
          system: f nixpkgs.legacyPackages.${system}
        );

      treefmtFor =
        pkgs:
        treefmt-nix.lib.evalModule pkgs {
          projectRootFile = "flake.nix";
          programs = {
            nixfmt.enable = true;
            dprint = {
              enable = true;
              includes = [
                "*.md"
                "*.json"
                "*.yaml"
                "*.yml"
              ];
              settings = {
                markdown.textWrap = "maintain";
                plugins = pkgs.dprint-plugins.getPluginList (
                  plugins: with plugins; [
                    dprint-plugin-markdown
                    dprint-plugin-json
                    g-plane-pretty_yaml
                  ]
                );
              };
            };
          };
          settings.formatter.dprint.options = [ "--no-gitignore" ];
          settings.global.excludes = [ "package-lock.json" ];
        };

      linkNodeModules =
        pkgs:
        let
          built = pkgs.importNpmLock.buildNodeModules {
            npmRoot = ./.;
            nodejs = pkgs.nodejs_26;
          };
        in
        ''
          mkdir -p node_modules
          ln -sfn ${built}/node_modules/{.bin,.package-lock.json,*} node_modules/
        '';
    in
    {
      packages = forAllSystems (pkgs: {
        dict-handedict = inputs.dict-handedict.packages.${pkgs.stdenv.hostPlatform.system}.full;
        dict-cedict = inputs.dict-cedict.packages.${pkgs.stdenv.hostPlatform.system}.full;
        chars-guder = inputs.chars-guder.packages.${pkgs.stdenv.hostPlatform.system}.default;
        chars-makemeahanzi = inputs.chars-makemeahanzi.packages.${pkgs.stdenv.hostPlatform.system}.default;
        sentence-roles = inputs.sentence-roles.packages.${pkgs.stdenv.hostPlatform.system}.web;
        models = pkgs.linkFarm "lens-models" {
          "small/detection.onnx" = inputs.detection-small;
          "small/recognition.onnx" = inputs.recognition-small;
          "small/characters.txt" = inputs.characters-small;
          "tiny/detection.onnx" = inputs.detection-tiny;
          "tiny/recognition.onnx" = inputs.recognition-tiny;
          "tiny/characters.txt" = inputs.characters-tiny;
          "LICENSES/Apache-2.0.txt" = "${pkgs.spdx-license-list-data.text}/text/Apache-2.0.txt";
        };
      });

      checks = forAllSystems (pkgs: {
        formatting = (treefmtFor pkgs).config.build.check self;
        tests = pkgs.runCommand "lens-tests" { nativeBuildInputs = [ pkgs.nodejs_26 ]; } ''
          cp -r --no-preserve=mode ${self} lens
          cd lens
          ${linkNodeModules pkgs}
          npm run test
          touch $out
        '';
      });

      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          packages = with pkgs; [
            nodejs_26
            (treefmtFor pkgs).config.build.wrapper
            prek
            typos
            reuse
            statix
            deadnix
            actionlint
            zizmor
          ];
          shellHook = ''
            if [ -f package-lock.json ] && { [ ! -e node_modules ] || [ -L node_modules/.package-lock.json ]; }; then
              ${linkNodeModules pkgs}
            fi
          '';
        };
      });

      formatter = forAllSystems (pkgs: (treefmtFor pkgs).config.build.wrapper);
    };
}
