// Written by scripts/photos/export.py from scripts/photos/catalogue.json and the pictures found in the
// source folder. Do not edit by hand: change the catalogue or the pictures and run the pipeline again.
// A piece with standIn shows another slot's pictures and data until its own pictures exist.
import type { Garment } from "@/registry/hangline/types";

export const garments: (Garment & { standIn?: string })[] = [
  {
    "id": "g01",
    "slug": "lofta-cropped-puffer",
    "href": "/pieces/lofta-cropped-puffer",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRkoBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSL0AAAARgGJt2zLl+b6ZwbUTXSPVWQFJm1bqQHR3ZwUe3aE6rMOdb973Kd8/a4iICQBgImi7f+pExCAw94uUQniNTRt7VRF9HsswBrBYJ5VUctdaWJTSCUnqPysRCqOXjl6nUwhbXDLmEz4Yg+w3qk/5lwNUUBkorAZa6YIcO4Ge+PqAef7HswpsU2POK8Id4ICvDPziHnDBtejYyML88FR0j8fAtXQjcEGugFPWhxPD4XA4KdzFTaC8IRFeg+zGIgAAVlA4IGYAAADQAwCdASoQABIAPxFysFAsJqSisAgBgCIJZgCdAfwAmvxOYXdGXgAA/t70p7AT+PAlD66Z8eFvWhhBhDhRGVVK4Az7ybznYDUC1isw460387Jj67zf1j0fgPyB9iehKBXrElmSAAA=",
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "lqip": "data:image/webp;base64,UklGRrwBAABXRUJQVlA4WAoAAAAQAAAADwAAGAAAQUxQSPcAAAARkKNt27FH94dYJcukTe8NpEuXrMG2bdvm2J5pbds2P7538WENETEBcFcU+JTVsPMP7l+OVxU3IJEkMwAJgCSFNTy1LMt61RsNCZDlY/S8HSpJCpJp2A6hMRuqinZh0tW0N6HKOE/LzebTACD8E4WboJkAJFHQ02ImkEXLy2QhUELTzzDQ728H2PRj8RxwhsKLvApc4S/DzfzDh2rgffvYJwrHj4v2y8jQd9z7l67aRX6JwvLTSiEcQkw8X5cgqzk0HSbzAxVARS4Nfv5Eg81QAVWqoc4bN6hzUHKgmxpPX6DOebhMUePmIercgQIo2KDGyV3qPAoFAFZQOCCeAAAAUAQAnQEqEAAZAD8RcLBQLCYkorAIAYAiCWwAnTKEdwHQZM5/uaQtNn044AD+4MR+D9il4HUcsPVlMJnFiEoL11C4crtiqQpxLmXVRmB1ZpKTEkwA7cyeh7j7UaEV4yZy9sisTHRqiRzOW0zkqwFmjecq2agLDlDF9j9veTTqfHWlKtIB2I8Jv2SanPCe8t+qA2cM46e8Wcx4k8USAAA=",
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlQBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLEAAAARgJpt27LlfgV3ujOAQ6J6tsoAnt2S2wYkl0SC7K4LuEP87LnL9zJDREwAAGXR/v7YAqvgrCTJUsQqnT71F0VR9D2ZqRSgsUMKKeSu0jCooR+JiEQea2EsZsSXWF+WYJW6ZhgX8sEo5HsUJ4MioI6hK2Qz0Enf5bMPmPnfHLDyv1Vgj+LHB8J94Fje6PyRA+COHX1DIyOjoxO9/TwDNj9S4SzxloGUXFgn8lIBQMGpAAAAVlA4IHwAAADwAwCdASoQABIAPxFysFAsJqSisAgBgCIJZlTARhYhJWwHX3h2OIoAAP7rg3qm38VW1+E1jpqimW9ZHxPwC7PXL73by4MoBn6f1sW2It7lXmSFXTUnC2XF5b2ugRuHN6qVtE5zO5F1pfBJgiSEtI0RWtDwnlhDOCwgAAAA",
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAAAQBQCdASoYABgAPxF+tlWsJ6SjKAgBgCIJQBe6Ai+SB76M0agwbHXTLpxclQUL4e/gAP7V9wh7Wt1XoQG5QXlnN/InKE3ZY8F/DgmwydCCgo3h6FAN4nKwBLlNbXz1HQqlYxmnBqHw7gZ7pnkGJadCAOIV700pagomx++EQAA=",
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      },
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRlgBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSMYAAAARgFvbtmplP/sGITTg7hqRk1HAJ9fQ3SXS2DN395wCGNRgkXPfu2d/ryEiJgCA4aD3+WUAjoGkWf8ky5DQMEOT7+Jp/TGdbhiAiV1ShEJemiZMlFFpCkX/sxGWjWFRpJBUMg/bxC1dSejxyTCQ/kpNCknhVyZQLCJCidesB5rpxlGELsNAJ12SQpKKXcAclSRVXAZWUtsEjqiZQIvHY+CKnx4T//EMeNRjeRWV1fU1DeWb+go4ZROStnILKAunmVa8bWW0lAJWUDggbAAAAPADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6ZQAE5DN/55vOS9zgAA/tPevmAoNRpnAEnWocMaCmMldd68UYnIr0q83eel7PNChUgliDZlkyLFDSUoaS1pzX+eAh5IVXvwX0WbaNB34AAAAA==",
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "lqip": "data:image/webp;base64,UklGRroBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSPAAAAARgGLb2rLlvt+Pa3aHSRDJTIPE+hvuNHf35JLcIbm7OyOwz78bPmEKETEBgADivi2D2YAAIBBdfmdZlvXVlggBIYXs0vUjRkgByKVi2iyZDQiQsGUadDStt2Ag9peWE01mATk06KrTD+RT99IPDHgxuAys0XAzeSqw5+0xGGc0vbyFiytvr2HSP55CcOLtSsK+rrvp+gEwSs+jQGreME2byQV/JgD4qfHnmxo7ASAwoIYqry+pcTYgEAhALRUuLFPlEiRbK2W2DVHltlMPZVbUU+EOhG2EMkuqqfDQ5sMkZVaVU+UZYJujwvIKqnz0QQBWUDggpAAAALAEAJ0BKhAAGgA/EXCwUCwmJKKwCAGAIglAE6ZQjwM6IBZCX3TqoKmnPxF0qoAA9zzDexXo5gkfGGIDFs0fvW9AFXy7pNzj6LCVa6F/3SSa68UFDHxoeDaqb/sm0OsLMO8qZL3nhIPfAOhRM1q53zaTHuQonEGHbicZ2eraR8vTlNO/b/F8kX081qal29O+BZFCAHBqW4mQSUeYg0GM/1+DwAAA",
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlIBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLoAAAARgFtt2/LkeeNJJTi1V6Gjc5fWpaSO1tgGGQOHLaBzWMDd/fveB/tghYiYAADiR93eXRd8HjjLz0itBwSASGT2hNbqbb4YAnhkhbSkkgdRES9a+GZVVe0Lc/B5Macf+qvRXZ8gdkv7myoTQBeNOt+ZAWb47vrgArDGD5fhjk+2aVyWV8WF53/7SNS+ke9OKtsa+LxB584T+/vMdUMylUpmcrlU240dH+Eh3N5zTlSsT0rQ92tA8pu1+DdWUDggcgAAANADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6HEADk6jmn5Zs54AAD+Z4gcbIWuW8MULCuntazX3jQPQWvXGLxiZkzSr92vMUJ66MEzNrMkfNW/vf6/f6HIT+aFJDu90UiO3qGj09qFPdpIKPGKkRagAA==",
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRqwAAABXRUJQVlA4IKAAAABwBACdASoYABgAPxF2slGsJySiqA1RgCIJZQDA3A/Cq0Ap9zDQtDHqrFMOAAD9/M0nfvcTdoNwP+VpsU74Qk9BsA3l4R1Pd5ltxuR8dnIypIQy6DWiPmhQOh+2AJ/aEVPT0G8o/bTpf03/8YXO//+KTg2bXLCDYw2svYS29EDkSRX7fH/nZIVD7HpKoyjHZd8WbKU9LLJHaJbNNHJ1wAAA",
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 104,
          "length": 52,
          "sleeve": 60
        },
        {
          "size": "S",
          "chest": 110,
          "length": 54,
          "sleeve": 61
        },
        {
          "size": "M",
          "chest": 116,
          "length": 56,
          "sleeve": 62
        },
        {
          "size": "L",
          "chest": 122,
          "length": 58,
          "sleeve": 63
        },
        {
          "size": "XL",
          "chest": 128,
          "length": 60,
          "sleeve": 64
        }
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": [
      "a04",
      "a07"
    ]
  },
  {
    "id": "g02",
    "slug": "brecken-varsity-jacket",
    "href": "/pieces/brecken-varsity-jacket",
    "name": "Brecken varsity jacket",
    "price": 189,
    "currency": "EUR",
    "description": "Felted wool body, smooth cream sleeves and striped ribbing, closed with plain snaps.",
    "material": "Wool blend body, polyurethane-coated cotton sleeves, rib-knit trims.",
    "care": "Dry clean only.",
    "colourways": [
      {
        "name": "Forest and cream",
        "swatch": "#1E3B2E",
        "photo": {
          "src": "/hangline/garments/g02-front-760.webp",
          "srcSet": "/hangline/garments/g02-front-480.webp 480w, /hangline/garments/g02-front-760.webp 760w",
          "width": 760,
          "height": 924,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 1.0267,
          "shadow": {
            "near": "/hangline/garments/g02-shadow-near.webp",
            "far": "/hangline/garments/g02-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRm4BAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSMgAAAARgFvbtmplP/m4hp/I3SHyzN0yiEhphdALYFABg8hpwN0hcvf3ztnYfTVExAQAcGxkr25kwLHx1wY69smdJsAGYKF2hRQh5ythwbHKPPpCivCzwnJcjPOD/35wEi5Chyr/iR64QLEqjSp5wCA9k8cBYCTYMDBH3+RzBhEHFJNw0w7fU03Ky+RCL9hLah2VQb8KmkmKqKqKeKrlvdxfoHH6g+X1Mjt0cHLz9nZ1sdP/8JqaxSlERCamhOOjgYcrJ7avzILRam+zAFZQOCCAAAAAkAMAnQEqEAATAD8RcrBQLCakorAIAYAiCWMAuwAS87pu7ARHMAD+u2V3qCz1WGLGWRhaCWlww9tRXC/1SDdug+0aUPEgksfC1eiPbNFdEoV0qwJOM4qFHmtzEB+0VH7zOsjBKCgWomGTlL04/U/7WP93OOLH+dwIFq5JGx3AAAA=",
          "outline": "40.2% 0.0%, 35.4% 6.0%, 25.8% 10.1%, 18.5% 14.1%, 15.1% 18.1%, 13.4% 22.1%, 12.0% 26.1%, 10.8% 30.1%, 9.6% 34.1%, 8.4% 38.2%, 7.5% 42.3%, 6.7% 46.3%, 5.8% 50.3%, 5.2% 54.3%, 4.6% 58.3%, 4.1% 62.4%, 3.7% 66.4%, 3.5% 70.4%, 3.3% 74.4%, 3.1% 78.4%, 3.1% 82.4%, 3.0% 86.5%, 3.9% 90.5%, 4.1% 97.5%, 94.5% 97.5%, 94.9% 90.5%, 95.9% 86.5%, 96.1% 82.4%, 96.1% 78.4%, 96.1% 74.4%, 95.9% 70.4%, 95.7% 66.4%, 95.4% 62.4%, 95.0% 58.3%, 94.4% 54.3%, 93.7% 50.3%, 93.0% 46.3%, 92.1% 42.3%, 91.2% 38.2%, 90.1% 34.1%, 89.0% 30.1%, 87.8% 26.1%, 86.3% 22.1%, 84.6% 18.1%, 81.5% 14.1%, 74.0% 10.1%, 64.5% 6.0%, 59.6% 0.0%",
          "alt": "Brecken varsity jacket in forest and cream, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g02-worn-668.webp",
            "srcSet": "/hangline/garments/g02-worn-480.webp 480w, /hangline/garments/g02-worn-668.webp 668w",
            "width": 668,
            "height": 1072,
            "lqip": "data:image/webp;base64,UklGRqoBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSO0AAAARkKNt27FH94egZO3OWkDaHOnSmaVT2bat3qhsdlafLWDm1/u+9+D7vjVExAQAgG4CgKHD2gAanh47AMNCQ8y4IDkXh/91NP2QUpLe6UBNM5FJ+kjSJ1kD08Sq9NLSJ26hI+CT0krxKwyIVYq2kulANoWdj2VAL31OFoANCjvBI+DOieSbjntKRxruKJw8ArdOBG+AXWenwAp9dj7OAlkUdpIZQLJSNkp5IoFwUllJ/gqCjolfUtHtpRLfrdBhYoYeXn7Qw1GYgKmP0MWpPbo5qP+HYbpYME0X+2HRSzfTaulik1U7vYwspYsVMAEAVlA4IJYAAABwBACdASoQABoAPxFwsFAsJiSisAgBgCIJYwC7AdwN3BsqB9mmv1W/YxGqAAD+cx4nC1C11yyg7s2/Qu1ZBoyUCYxCFAnAUnO70PFqYB4SGwlca5Nea0hOPgOavz+80id7K7k6Da6JI5klgpYlxoX+gChxsQdW5hcyZaGg5Tl7MZ5yAdVAdyWNfpzSwhOU70rIZMIXAAA=",
            "alt": "Brecken varsity jacket in forest and cream, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g02-back-760.webp",
            "srcSet": "/hangline/garments/g02-back-480.webp 480w, /hangline/garments/g02-back-760.webp 760w",
            "width": 760,
            "height": 924,
            "lqip": "data:image/webp;base64,UklGRnABAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSNUAAAARgGPb2rHn+fT/K+lT2XY627ZRZzCpVGYaNmvbtv2998ZjiIgJEBFDl+j9eR8xDPmpi1Tskov5IrqI6JI4RSpFjiWIJroW+cYPRSibbzGabkonXwECeGWPmJq1AfsHYWPd1CQcP4mfKkSkjR8gCAIfbBLp5Dv+fGeHyAhtEATBD/aJY5MKfyqumO63BAmCoOKFW7RN/JMvQekESBAEFRFfTNBWv9okE6p4MMc/h56ZlIGB9o3N3f39ve3V+tP3YH/2isNyOJ0OS5PNB1eX7BBN/tQSMwwAVlA4IHQAAADwAwCdASoQABMAPxFysVAsJqSisAgBgCIJYwC7ACB9F5tyaUHqW2oAAP7NFPPTueeb0YoV3uBaW4vfQrwCbwAsa8nl3nRX1IbovXJk0M4C+msGbIOZ1HmtzEB9fb8Jl/Q/vvcQ51Wjl2PLuwBJd90X3zAAAA==",
            "alt": "Brecken varsity jacket in forest and cream, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g02-close-960.webp",
            "srcSet": "/hangline/garments/g02-close-480.webp 480w, /hangline/garments/g02-close-960.webp 960w, /hangline/garments/g02-close-1024.webp 1024w",
            "width": 1024,
            "height": 1024,
            "lqip": "data:image/webp;base64,UklGRogAAABXRUJQVlA4IHwAAABwBQCdASoYABgAPxFqs1AsJaSisBgMAYAiCWMAxnxX9SkwZuA3Xs71S9HcbhPh/2DGrlYAAP7ujrFl6mu3jEB56MGBk8ByYKJ/2XJlTFPjzOMiPEtNiWKjkEQJ7EZ0zjIzZQfscLDcbY5TQ74oAu7dpwGCJOxGSKEwAAAA",
            "alt": "Brecken varsity jacket in forest and cream, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 2
          },
          {
            "label": "S",
            "stock": 5
          },
          {
            "label": "M",
            "stock": 7
          },
          {
            "label": "L",
            "stock": 0
          },
          {
            "label": "XL",
            "stock": 1
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 100,
          "length": 64,
          "sleeve": 61
        },
        {
          "size": "S",
          "chest": 106,
          "length": 66,
          "sleeve": 62
        },
        {
          "size": "M",
          "chest": 112,
          "length": 68,
          "sleeve": 63
        },
        {
          "size": "L",
          "chest": 118,
          "length": 70,
          "sleeve": 64
        },
        {
          "size": "XL",
          "chest": 124,
          "length": 72,
          "sleeve": 65
        }
      ],
      "fitNote": "True to size, with room for a hoodie underneath."
    },
    "wearWith": [
      "a04",
      "a02"
    ]
  },
  {
    "id": "g03",
    "slug": "dunmo-boxy-leather-jacket",
    "href": "/pieces/dunmo-boxy-leather-jacket",
    "name": "Dunmo boxy leather jacket",
    "price": 249,
    "currency": "EUR",
    "description": "A short, square cut in soft leather, with a wide collar and two flap pockets.",
    "material": "Lamb leather, cotton lining.",
    "care": "Specialist leather clean only.",
    "colourways": [
      {
        "name": "Chocolate",
        "swatch": "#4A3226",
        "photo": {
          "src": "/hangline/garments/g03-front-722.webp",
          "srcSet": "/hangline/garments/g03-front-480.webp 480w, /hangline/garments/g03-front-722.webp 722w",
          "width": 722,
          "height": 856,
          "hook": [
            0.5,
            0.0023
          ],
          "size": 0.9511,
          "shadow": {
            "near": "/hangline/garments/g03-shadow-near.webp",
            "far": "/hangline/garments/g03-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRlwBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSMcAAAARgF3btrFn3/PFtp5s2zYfVUYa+JNWkgaSCtyAS7DNe8/+XUNETAAA8dB1fNELTxBqgKUP8msZMAAMKrZJ58idahiIKbyhU1Id74uMxMLHH4b94TpiBQdqw1k9giD1gRpO+ZQONFEZUdkKLNFG+ucq4ON/NBvAZnRbwC5tJMtdyAWtaoiq5blk3jBUlaGXaSUfvHz6J0n3/MTHguZ/jmVV1LS21NbmrPGleFh/SxBx0X1ULfAx1XgiIrGmj2xInxhBeIPU1ZkkAFZQOCBuAAAAkAMAnQEqEAATAD8RcrBQLCakorAIAYAiCUdwAxgA4Zqcevo6AAD+6veSC8Lf1P68vIZ7RHjQ2JteBJiUzTVwlpZtBoIAIgJykWp7WEBZb0LupLuKwgHPL2inIN30SB5IsoxvlI/uZ6UU6GKrDAA=",
          "outline": "39.2% 0.0%, 34.0% 6.1%, 26.8% 10.2%, 19.3% 14.1%, 16.3% 18.2%, 14.3% 22.2%, 12.9% 26.2%, 11.8% 30.3%, 11.0% 34.2%, 10.0% 38.3%, 9.2% 42.3%, 8.4% 46.3%, 7.7% 50.4%, 7.1% 54.3%, 6.4% 58.4%, 5.9% 62.4%, 5.4% 66.4%, 4.9% 70.4%, 4.5% 74.4%, 4.2% 78.4%, 3.8% 82.4%, 3.4% 86.4%, 3.2% 90.5%, 2.8% 97.5%, 96.1% 97.5%, 95.9% 90.5%, 95.8% 86.4%, 95.7% 82.4%, 95.4% 78.4%, 95.2% 74.4%, 95.0% 70.4%, 94.6% 66.4%, 94.1% 62.4%, 93.6% 58.4%, 93.0% 54.3%, 92.3% 50.4%, 91.6% 46.3%, 90.8% 42.3%, 90.1% 38.3%, 89.2% 34.2%, 88.2% 30.3%, 87.1% 26.2%, 85.8% 22.2%, 83.7% 18.2%, 80.7% 14.1%, 73.2% 10.2%, 66.0% 6.1%, 60.9% 0.0%",
          "alt": "Dunmo boxy leather jacket in chocolate, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g03-worn-714.webp",
            "srcSet": "/hangline/garments/g03-worn-480.webp 480w, /hangline/garments/g03-worn-714.webp 714w",
            "width": 714,
            "height": 1089,
            "lqip": "data:image/webp;base64,UklGRpYBAABXRUJQVlA4WAoAAAAQAAAADwAAFwAAQUxQSOgAAAARkGJr27JV9/N+uCYmQKN5ZQiQmQMDcE3a3bVps0Ryd3d3l1du4JzvG0NETAAAeAox0VAe/ise0HFy1Ago+QdI7iDJ5mQAEBXbaWmds3R98UpCUEljSNIY1iJEvE1j+F9j9kKARE33PzqbBGTT0NcwByii9tOsAnqCGA5DzdH6Wa564QdBHI+jsRjEcgEYofEzHAfqqP00m4BcHeBb5wKZDJwBxJW90P3jeFUUCQEu6egcLZcBEUm4oyNJy80QiCD+hpY3DzRcwz+xl9Tsn+A3FwEIos74xbxWfnESAkH4Eb+ZVcFPjkMBVlA4IIgAAADwAwCdASoQABgAPxFwsFAsJiSisAgBgCIJZQCdMoAA8Ir73FMRYLiAAP7aKV+Odzp42bE+fx+eZX+YAw980SXsEVezFbXbj1Xu21lP4NeknWgnY7/+aivOi39BquUvzyj1zfU9ZqByv5CCkoAtSGi53PzGz789hH9Ytl9MZhlxJlERxJaELwAA",
            "alt": "Dunmo boxy leather jacket in chocolate, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g03-back-722.webp",
            "srcSet": "/hangline/garments/g03-back-480.webp 480w, /hangline/garments/g03-back-722.webp 722w",
            "width": 722,
            "height": 856,
            "lqip": "data:image/webp;base64,UklGRlYBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSMQAAAARgFvbtmpl3/twd4nc3TVn0ABEZNoFgwKoxaEGYnd34u//v7s38qWFiJgAANbDyMPlKDyL/wZYCEqhecAAsOjal5yT9rphYEzZi3xK9PVdb2wW1hQlKTKiDWR52GEimc8jWOS9ySWjQnVAH5OKoq85YFGJZGRc68Cm4kqR0BZwqART+Do29lS+Ujh9V5R9yjG1Iu0NAZESKTonN9gdE0UqKTk+LM72dneODnWNzyxJ48PuFqmLgn63bak1nk3q2bY2g4wBVlA4IGwAAABwAwCdASoQABMAPxFysFAsJqSisAgBgCIJYw22ZIlI3v9tXQAA/oGuoP99YWDjVdw0yW6skxvLPChchCCEHC7yYZUoXr3P9JoUyN3y6fo9fls2Yn3jGyrNvudj381yqokxnwEqfkuLla2AAAA=",
            "alt": "Dunmo boxy leather jacket in chocolate, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g03-close-784.webp",
            "srcSet": "/hangline/garments/g03-close-480.webp 480w, /hangline/garments/g03-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAAAwBACdASoYABgAPwVurVArpqQisAwBcCCJZwAAcO48ZEA7mp5uG0ydEUAA/uyI+APJNcd58Ql6brK6wQOm8k3LU6JCdSgRP7NDFD0/xb6dV56MlqklC7uSJAAAAA==",
            "alt": "Dunmo boxy leather jacket in chocolate, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 1
          },
          {
            "label": "S",
            "stock": 3
          },
          {
            "label": "M",
            "stock": 4
          },
          {
            "label": "L",
            "stock": 2
          },
          {
            "label": "XL",
            "stock": 0
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 104,
          "length": 52,
          "sleeve": 60
        },
        {
          "size": "S",
          "chest": 110,
          "length": 54,
          "sleeve": 61
        },
        {
          "size": "M",
          "chest": 116,
          "length": 56,
          "sleeve": 62
        },
        {
          "size": "L",
          "chest": 122,
          "length": 58,
          "sleeve": 63
        },
        {
          "size": "XL",
          "chest": 128,
          "length": 60,
          "sleeve": 64
        }
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": [
      "a02",
      "a03"
    ]
  },
  {
    "id": "g04",
    "slug": "fadel-oversized-denim-jacket",
    "href": "/pieces/fadel-oversized-denim-jacket",
    "name": "Fadel oversized denim jacket",
    "price": 119,
    "currency": "EUR",
    "description": "Light vintage wash, cut big through the body with a dropped shoulder.",
    "material": "100% cotton denim, 12 oz.",
    "care": "Machine wash cold, inside out.",
    "colourways": [
      {
        "name": "Light vintage",
        "swatch": "#9DB9D6",
        "photo": {
          "src": "/hangline/garments/g04-front-750.webp",
          "srcSet": "/hangline/garments/g04-front-480.webp 480w, /hangline/garments/g04-front-750.webp 750w",
          "width": 750,
          "height": 903,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 1.0033,
          "shadow": {
            "near": "/hangline/garments/g04-shadow-near.webp",
            "far": "/hangline/garments/g04-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSLoAAAARgJtt27HnfvHHqFLZSWW01iTpnClSmRvYmgJVSqez+eIOvvefISImAIBUqD48roSW+C+A9nvyoRMQAASqtknnyKVSCAiRdU3nSe94mSmExjA/GfnJHmiFfW+jjF+DQuIlXZTjiQZKLH2UpykEumkZtOwGemlChn3AZHwTwA5tyHIb4ogu5HiAtCv6kOdFSv4Lv02Yj9nVjnF/VjT5t5GJ+cmx0dmZ2QXamm5eIZz2xca09jYV08Hm5mRWUDggbAAAAPADAJ0BKhAAEwA/EXKwUCwmpKKwCAGAIgljAJ0ygAEtFbhJY0p1ogAA/LFvFuY9fFo9IrzYv5I1jiSHC6tZpxh2TShZqI53p2KkJ93cRi9bh2Uh12PAfTLlCy7NbSDXuIkpmM44BmL8MxAAAA==",
          "outline": "39.5% 0.0%, 35.1% 6.0%, 26.9% 10.1%, 19.1% 14.1%, 16.5% 18.1%, 14.4% 22.1%, 13.3% 26.1%, 11.9% 30.2%, 11.3% 34.2%, 10.4% 38.2%, 9.6% 42.2%, 8.8% 46.3%, 8.1% 50.3%, 7.3% 54.3%, 6.8% 58.4%, 6.1% 62.3%, 5.6% 66.4%, 5.1% 70.4%, 4.5% 74.4%, 4.1% 78.5%, 3.7% 82.5%, 3.5% 86.5%, 3.2% 90.5%, 3.1% 97.6%, 96.4% 97.6%, 96.3% 90.5%, 96.0% 86.5%, 95.9% 82.5%, 95.6% 78.5%, 95.3% 74.4%, 94.8% 70.4%, 94.4% 66.4%, 93.9% 62.3%, 93.2% 58.4%, 92.5% 54.3%, 91.9% 50.3%, 91.2% 46.3%, 90.4% 42.2%, 89.5% 38.2%, 88.5% 34.2%, 87.6% 30.2%, 86.5% 26.1%, 85.2% 22.1%, 83.2% 18.1%, 80.5% 14.1%, 72.8% 10.1%, 65.1% 6.0%, 60.4% 0.0%",
          "alt": "Fadel oversized denim jacket in light vintage, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g04-worn-675.webp",
            "srcSet": "/hangline/garments/g04-worn-480.webp 480w, /hangline/garments/g04-worn-675.webp 675w",
            "width": 675,
            "height": 1080,
            "lqip": "data:image/webp;base64,UklGRqoBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSPMAAAARkKtt2yFG7/wzJxCnz5UadaocgG3blZMOlW3btlF5jXJ7G4N38c8cQ0RMAAAIBUJAEZCrQCIQCagSAZ+x114uV9M+EAAEyr+RH9+S3yshIOBP6hZp6aQfhIYu6zdpWeRvqx+aojzQpNTkE0WB5zdaMovfvYFAmrQ1GQRkULfTWQg0OGsHppwY3AQOadiZvAFuaTp5LnBOw8ljBcP6T7ufxhSQS8epgN/cEi2JuXvtC6gIo/6fyQCogKYWyAwGK/+hjDoN8z9IKviLd2+o29XxJydv+Jthsnr+YOMRfzFS1sQfLF3hL0ZD+6+bP5g4xZ+MhwYAVlA4IJAAAAAQBACdASoQABoAPxFysFAsJqSisAgBgCIJQBOgMYObGM82vXOJS2EeAAD+WsSk9UbUGoSg/hfi1Mdw+hrSvoza5yHtNh7BKYI23ODNSwsVqVMszOo0fsIQuDAxdUXANoX0kIZ3ZMkHWLJCuRa3RZL9fA0G8P2qcl6LoKddCqjtO/ZgpzfUnwVB0y+KMpEYAAA=",
            "alt": "Fadel oversized denim jacket in light vintage, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g04-back-750.webp",
            "srcSet": "/hangline/garments/g04-back-480.webp 480w, /hangline/garments/g04-back-750.webp 750w",
            "width": 750,
            "height": 903,
            "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSM4AAAARkKNt27FH94dUto0KvTt7BdmC7b3YSZvSaVPatqaa7/2++x7PFiJiAgBYDoofLgrgWvjdAqrfpbsK/NG2U1elIJAWYm0LsLEmQykwmoADG4U0/D0w33Ngu+iVJ5GSURtcB6sy/KPhAhyEnCr4U6BjF8j3xd9FyuQCzfL/QNJXHTAkj6IoytMgMCvDvxpNALvyKYqifK0j7Io+/xroIjTtXaIoigz4nlqkb6++MZ7nGZ96Syi6ndvQX/f3TlIRGpnbXN86MN7dUpkdF4r/B1ZQOCBYAAAAUAMAnQEqEAATAD8RcrBQLCakorAIAYAiCWMAnQAj8ZFyEEwA/Gf+L7f2p9T9nvNZe0vMzM7OuZyrWZHWVc2+gZu9nr30Smm7NrimrfELA2JwY/CQSwAAAA==",
            "alt": "Fadel oversized denim jacket in light vintage, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g04-close-784.webp",
            "srcSet": "/hangline/garments/g04-close-480.webp 480w, /hangline/garments/g04-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRpgAAABXRUJQVlA4IIwAAADQBACdASoYABgAPvVmqFAqpaQit+gBUB6JQBibBNPRt+7UC+sAjjpBFHkOFeBW8AD9za9pygfChet5x3NATdh3oaNPsskr7KHNuE9yv8f2V3WaXlrhQVbyya3fuqfHq/al+tPTdb+VMrzvTDUP26uiWmIkmfctZC2ctaryAFuVGJDU9Zum58MGUoAAAA==",
            "alt": "Fadel oversized denim jacket in light vintage, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 4
          },
          {
            "label": "S",
            "stock": 0
          },
          {
            "label": "M",
            "stock": 6
          },
          {
            "label": "L",
            "stock": 5
          },
          {
            "label": "XL",
            "stock": 3
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 116,
          "length": 66,
          "sleeve": 56
        },
        {
          "size": "S",
          "chest": 122,
          "length": 68,
          "sleeve": 57
        },
        {
          "size": "M",
          "chest": 128,
          "length": 70,
          "sleeve": 58
        },
        {
          "size": "L",
          "chest": 134,
          "length": 72,
          "sleeve": 59
        },
        {
          "size": "XL",
          "chest": 140,
          "length": 74,
          "sleeve": 60
        }
      ],
      "fitNote": "Cut big on purpose: size down one for a regular fit."
    },
    "wearWith": [
      "a01",
      "a03"
    ]
  },
  {
    "id": "g05",
    "slug": "lofta-cropped-puffer-2",
    "href": "/pieces/lofta-cropped-puffer-2",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRlgBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSMYAAAARgFvbtmplP/sGITTg7hqRk1HAJ9fQ3SXS2DN395wCGNRgkXPfu2d/ryEiJgCA4aD3+WUAjoGkWf8ky5DQMEOT7+Jp/TGdbhiAiV1ShEJemiZMlFFpCkX/sxGWjWFRpJBUMg/bxC1dSejxyTCQ/kpNCknhVyZQLCJCidesB5rpxlGELsNAJ12SQpKKXcAclSRVXAZWUtsEjqiZQIvHY+CKnx4T//EMeNRjeRWV1fU1DeWb+go4ZROStnILKAunmVa8bWW0lAJWUDggbAAAAPADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6ZQAE5DN/55vOS9zgAA/tPevmAoNRpnAEnWocMaCmMldd68UYnIr0q83eel7PNChUgliDZlkyLFDSUoaS1pzX+eAh5IVXvwX0WbaNB34AAAAA==",
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "lqip": "data:image/webp;base64,UklGRroBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSPAAAAARgGLb2rLlvt+Pa3aHSRDJTIPE+hvuNHf35JLcIbm7OyOwz78bPmEKETEBgADivi2D2YAAIBBdfmdZlvXVlggBIYXs0vUjRkgByKVi2iyZDQiQsGUadDStt2Ag9peWE01mATk06KrTD+RT99IPDHgxuAys0XAzeSqw5+0xGGc0vbyFiytvr2HSP55CcOLtSsK+rrvp+gEwSs+jQGreME2byQV/JgD4qfHnmxo7ASAwoIYqry+pcTYgEAhALRUuLFPlEiRbK2W2DVHltlMPZVbUU+EOhG2EMkuqqfDQ5sMkZVaVU+UZYJujwvIKqnz0QQBWUDggpAAAALAEAJ0BKhAAGgA/EXCwUCwmJKKwCAGAIglAE6ZQjwM6IBZCX3TqoKmnPxF0qoAA9zzDexXo5gkfGGIDFs0fvW9AFXy7pNzj6LCVa6F/3SSa68UFDHxoeDaqb/sm0OsLMO8qZL3nhIPfAOhRM1q53zaTHuQonEGHbicZ2eraR8vTlNO/b/F8kX081qal29O+BZFCAHBqW4mQSUeYg0GM/1+DwAAA",
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlIBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLoAAAARgFtt2/LkeeNJJTi1V6Gjc5fWpaSO1tgGGQOHLaBzWMDd/fveB/tghYiYAADiR93eXRd8HjjLz0itBwSASGT2hNbqbb4YAnhkhbSkkgdRES9a+GZVVe0Lc/B5Macf+qvRXZ8gdkv7myoTQBeNOt+ZAWb47vrgArDGD5fhjk+2aVyWV8WF53/7SNS+ke9OKtsa+LxB584T+/vMdUMylUpmcrlU240dH+Eh3N5zTlSsT0rQ92tA8pu1+DdWUDggcgAAANADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6HEADk6jmn5Zs54AAD+Z4gcbIWuW8MULCuntazX3jQPQWvXGLxiZkzSr92vMUJ66MEzNrMkfNW/vf6/f6HIT+aFJDu90UiO3qGj09qFPdpIKPGKkRagAA==",
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRqwAAABXRUJQVlA4IKAAAABwBACdASoYABgAPxF2slGsJySiqA1RgCIJZQDA3A/Cq0Ap9zDQtDHqrFMOAAD9/M0nfvcTdoNwP+VpsU74Qk9BsA3l4R1Pd5ltxuR8dnIypIQy6DWiPmhQOh+2AJ/aEVPT0G8o/bTpf03/8YXO//+KTg2bXLCDYw2svYS29EDkSRX7fH/nZIVD7HpKoyjHZd8WbKU9LLJHaJbNNHJ1wAAA",
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      },
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRkoBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSL0AAAARgGJt2zLl+b6ZwbUTXSPVWQFJm1bqQHR3ZwUe3aE6rMOdb973Kd8/a4iICQBgImi7f+pExCAw94uUQniNTRt7VRF9HsswBrBYJ5VUctdaWJTSCUnqPysRCqOXjl6nUwhbXDLmEz4Yg+w3qk/5lwNUUBkorAZa6YIcO4Ge+PqAef7HswpsU2POK8Id4ICvDPziHnDBtejYyML88FR0j8fAtXQjcEGugFPWhxPD4XA4KdzFTaC8IRFeg+zGIgAAVlA4IGYAAADQAwCdASoQABIAPxFysFAsJqSisAgBgCIJZgCdAfwAmvxOYXdGXgAA/t70p7AT+PAlD66Z8eFvWhhBhDhRGVVK4Az7ybznYDUC1isw460387Jj67zf1j0fgPyB9iehKBXrElmSAAA=",
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "lqip": "data:image/webp;base64,UklGRrwBAABXRUJQVlA4WAoAAAAQAAAADwAAGAAAQUxQSPcAAAARkKNt27FH94dYJcukTe8NpEuXrMG2bdvm2J5pbds2P7538WENETEBcFcU+JTVsPMP7l+OVxU3IJEkMwAJgCSFNTy1LMt61RsNCZDlY/S8HSpJCpJp2A6hMRuqinZh0tW0N6HKOE/LzebTACD8E4WboJkAJFHQ02ImkEXLy2QhUELTzzDQ728H2PRj8RxwhsKLvApc4S/DzfzDh2rgffvYJwrHj4v2y8jQd9z7l67aRX6JwvLTSiEcQkw8X5cgqzk0HSbzAxVARS4Nfv5Eg81QAVWqoc4bN6hzUHKgmxpPX6DOebhMUePmIercgQIo2KDGyV3qPAoFAFZQOCCeAAAAUAQAnQEqEAAZAD8RcLBQLCYkorAIAYAiCWwAnTKEdwHQZM5/uaQtNn044AD+4MR+D9il4HUcsPVlMJnFiEoL11C4crtiqQpxLmXVRmB1ZpKTEkwA7cyeh7j7UaEV4yZy9sisTHRqiRzOW0zkqwFmjecq2agLDlDF9j9veTTqfHWlKtIB2I8Jv2SanPCe8t+qA2cM46e8Wcx4k8USAAA=",
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlQBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLEAAAARgJpt27LlfgV3ujOAQ6J6tsoAnt2S2wYkl0SC7K4LuEP87LnL9zJDREwAAGXR/v7YAqvgrCTJUsQqnT71F0VR9D2ZqRSgsUMKKeSu0jCooR+JiEQea2EsZsSXWF+WYJW6ZhgX8sEo5HsUJ4MioI6hK2Qz0Enf5bMPmPnfHLDyv1Vgj+LHB8J94Fje6PyRA+COHX1DIyOjoxO9/TwDNj9S4SzxloGUXFgn8lIBQMGpAAAAVlA4IHwAAADwAwCdASoQABIAPxFysFAsJqSisAgBgCIJZlTARhYhJWwHX3h2OIoAAP7rg3qm38VW1+E1jpqimW9ZHxPwC7PXL73by4MoBn6f1sW2It7lXmSFXTUnC2XF5b2ugRuHN6qVtE5zO5F1pfBJgiSEtI0RWtDwnlhDOCwgAAAA",
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAAAQBQCdASoYABgAPxF+tlWsJ6SjKAgBgCIJQBe6Ai+SB76M0agwbHXTLpxclQUL4e/gAP7V9wh7Wt1XoQG5QXlnN/InKE3ZY8F/DgmwydCCgo3h6FAN4nKwBLlNbXz1HQqlYxmnBqHw7gZ7pnkGJadCAOIV700pagomx++EQAA=",
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 104,
          "length": 52,
          "sleeve": 60
        },
        {
          "size": "S",
          "chest": 110,
          "length": 54,
          "sleeve": 61
        },
        {
          "size": "M",
          "chest": 116,
          "length": 56,
          "sleeve": 62
        },
        {
          "size": "L",
          "chest": 122,
          "length": 58,
          "sleeve": 63
        },
        {
          "size": "XL",
          "chest": 128,
          "length": 60,
          "sleeve": 64
        }
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": [
      "a04",
      "a07"
    ],
    "standIn": "g01"
  },
  {
    "id": "g06",
    "slug": "brecken-varsity-jacket-2",
    "href": "/pieces/brecken-varsity-jacket-2",
    "name": "Brecken varsity jacket",
    "price": 189,
    "currency": "EUR",
    "description": "Felted wool body, smooth cream sleeves and striped ribbing, closed with plain snaps.",
    "material": "Wool blend body, polyurethane-coated cotton sleeves, rib-knit trims.",
    "care": "Dry clean only.",
    "colourways": [
      {
        "name": "Forest and cream",
        "swatch": "#1E3B2E",
        "photo": {
          "src": "/hangline/garments/g02-front-760.webp",
          "srcSet": "/hangline/garments/g02-front-480.webp 480w, /hangline/garments/g02-front-760.webp 760w",
          "width": 760,
          "height": 924,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 1.0267,
          "shadow": {
            "near": "/hangline/garments/g02-shadow-near.webp",
            "far": "/hangline/garments/g02-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRm4BAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSMgAAAARgFvbtmplP/m4hp/I3SHyzN0yiEhphdALYFABg8hpwN0hcvf3ztnYfTVExAQAcGxkr25kwLHx1wY69smdJsAGYKF2hRQh5ythwbHKPPpCivCzwnJcjPOD/35wEi5Chyr/iR64QLEqjSp5wCA9k8cBYCTYMDBH3+RzBhEHFJNw0w7fU03Ky+RCL9hLah2VQb8KmkmKqKqKeKrlvdxfoHH6g+X1Mjt0cHLz9nZ1sdP/8JqaxSlERCamhOOjgYcrJ7avzILRam+zAFZQOCCAAAAAkAMAnQEqEAATAD8RcrBQLCakorAIAYAiCWMAuwAS87pu7ARHMAD+u2V3qCz1WGLGWRhaCWlww9tRXC/1SDdug+0aUPEgksfC1eiPbNFdEoV0qwJOM4qFHmtzEB+0VH7zOsjBKCgWomGTlL04/U/7WP93OOLH+dwIFq5JGx3AAAA=",
          "outline": "40.2% 0.0%, 35.4% 6.0%, 25.8% 10.1%, 18.5% 14.1%, 15.1% 18.1%, 13.4% 22.1%, 12.0% 26.1%, 10.8% 30.1%, 9.6% 34.1%, 8.4% 38.2%, 7.5% 42.3%, 6.7% 46.3%, 5.8% 50.3%, 5.2% 54.3%, 4.6% 58.3%, 4.1% 62.4%, 3.7% 66.4%, 3.5% 70.4%, 3.3% 74.4%, 3.1% 78.4%, 3.1% 82.4%, 3.0% 86.5%, 3.9% 90.5%, 4.1% 97.5%, 94.5% 97.5%, 94.9% 90.5%, 95.9% 86.5%, 96.1% 82.4%, 96.1% 78.4%, 96.1% 74.4%, 95.9% 70.4%, 95.7% 66.4%, 95.4% 62.4%, 95.0% 58.3%, 94.4% 54.3%, 93.7% 50.3%, 93.0% 46.3%, 92.1% 42.3%, 91.2% 38.2%, 90.1% 34.1%, 89.0% 30.1%, 87.8% 26.1%, 86.3% 22.1%, 84.6% 18.1%, 81.5% 14.1%, 74.0% 10.1%, 64.5% 6.0%, 59.6% 0.0%",
          "alt": "Brecken varsity jacket in forest and cream, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g02-worn-668.webp",
            "srcSet": "/hangline/garments/g02-worn-480.webp 480w, /hangline/garments/g02-worn-668.webp 668w",
            "width": 668,
            "height": 1072,
            "lqip": "data:image/webp;base64,UklGRqoBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSO0AAAARkKNt27FH94egZO3OWkDaHOnSmaVT2bat3qhsdlafLWDm1/u+9+D7vjVExAQAgG4CgKHD2gAanh47AMNCQ8y4IDkXh/91NP2QUpLe6UBNM5FJ+kjSJ1kD08Sq9NLSJ26hI+CT0krxKwyIVYq2kulANoWdj2VAL31OFoANCjvBI+DOieSbjntKRxruKJw8ArdOBG+AXWenwAp9dj7OAlkUdpIZQLJSNkp5IoFwUllJ/gqCjolfUtHtpRLfrdBhYoYeXn7Qw1GYgKmP0MWpPbo5qP+HYbpYME0X+2HRSzfTaulik1U7vYwspYsVMAEAVlA4IJYAAABwBACdASoQABoAPxFwsFAsJiSisAgBgCIJYwC7AdwN3BsqB9mmv1W/YxGqAAD+cx4nC1C11yyg7s2/Qu1ZBoyUCYxCFAnAUnO70PFqYB4SGwlca5Nea0hOPgOavz+80id7K7k6Da6JI5klgpYlxoX+gChxsQdW5hcyZaGg5Tl7MZ5yAdVAdyWNfpzSwhOU70rIZMIXAAA=",
            "alt": "Brecken varsity jacket in forest and cream, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g02-back-760.webp",
            "srcSet": "/hangline/garments/g02-back-480.webp 480w, /hangline/garments/g02-back-760.webp 760w",
            "width": 760,
            "height": 924,
            "lqip": "data:image/webp;base64,UklGRnABAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSNUAAAARgGPb2rHn+fT/K+lT2XY627ZRZzCpVGYaNmvbtv2998ZjiIgJEBFDl+j9eR8xDPmpi1Tskov5IrqI6JI4RSpFjiWIJroW+cYPRSibbzGabkonXwECeGWPmJq1AfsHYWPd1CQcP4mfKkSkjR8gCAIfbBLp5Dv+fGeHyAhtEATBD/aJY5MKfyqumO63BAmCoOKFW7RN/JMvQekESBAEFRFfTNBWv9okE6p4MMc/h56ZlIGB9o3N3f39ve3V+tP3YH/2isNyOJ0OS5PNB1eX7BBN/tQSMwwAVlA4IHQAAADwAwCdASoQABMAPxFysVAsJqSisAgBgCIJYwC7ACB9F5tyaUHqW2oAAP7NFPPTueeb0YoV3uBaW4vfQrwCbwAsa8nl3nRX1IbovXJk0M4C+msGbIOZ1HmtzEB9fb8Jl/Q/vvcQ51Wjl2PLuwBJd90X3zAAAA==",
            "alt": "Brecken varsity jacket in forest and cream, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g02-close-960.webp",
            "srcSet": "/hangline/garments/g02-close-480.webp 480w, /hangline/garments/g02-close-960.webp 960w, /hangline/garments/g02-close-1024.webp 1024w",
            "width": 1024,
            "height": 1024,
            "lqip": "data:image/webp;base64,UklGRogAAABXRUJQVlA4IHwAAABwBQCdASoYABgAPxFqs1AsJaSisBgMAYAiCWMAxnxX9SkwZuA3Xs71S9HcbhPh/2DGrlYAAP7ujrFl6mu3jEB56MGBk8ByYKJ/2XJlTFPjzOMiPEtNiWKjkEQJ7EZ0zjIzZQfscLDcbY5TQ74oAu7dpwGCJOxGSKEwAAAA",
            "alt": "Brecken varsity jacket in forest and cream, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 2
          },
          {
            "label": "S",
            "stock": 5
          },
          {
            "label": "M",
            "stock": 7
          },
          {
            "label": "L",
            "stock": 0
          },
          {
            "label": "XL",
            "stock": 1
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 100,
          "length": 64,
          "sleeve": 61
        },
        {
          "size": "S",
          "chest": 106,
          "length": 66,
          "sleeve": 62
        },
        {
          "size": "M",
          "chest": 112,
          "length": 68,
          "sleeve": 63
        },
        {
          "size": "L",
          "chest": 118,
          "length": 70,
          "sleeve": 64
        },
        {
          "size": "XL",
          "chest": 124,
          "length": 72,
          "sleeve": 65
        }
      ],
      "fitNote": "True to size, with room for a hoodie underneath."
    },
    "wearWith": [
      "a04",
      "a02"
    ],
    "standIn": "g02"
  },
  {
    "id": "g07",
    "slug": "dunmo-boxy-leather-jacket-2",
    "href": "/pieces/dunmo-boxy-leather-jacket-2",
    "name": "Dunmo boxy leather jacket",
    "price": 249,
    "currency": "EUR",
    "description": "A short, square cut in soft leather, with a wide collar and two flap pockets.",
    "material": "Lamb leather, cotton lining.",
    "care": "Specialist leather clean only.",
    "colourways": [
      {
        "name": "Chocolate",
        "swatch": "#4A3226",
        "photo": {
          "src": "/hangline/garments/g03-front-722.webp",
          "srcSet": "/hangline/garments/g03-front-480.webp 480w, /hangline/garments/g03-front-722.webp 722w",
          "width": 722,
          "height": 856,
          "hook": [
            0.5,
            0.0023
          ],
          "size": 0.9511,
          "shadow": {
            "near": "/hangline/garments/g03-shadow-near.webp",
            "far": "/hangline/garments/g03-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRlwBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSMcAAAARgF3btrFn3/PFtp5s2zYfVUYa+JNWkgaSCtyAS7DNe8/+XUNETAAA8dB1fNELTxBqgKUP8msZMAAMKrZJ58idahiIKbyhU1Id74uMxMLHH4b94TpiBQdqw1k9giD1gRpO+ZQONFEZUdkKLNFG+ucq4ON/NBvAZnRbwC5tJMtdyAWtaoiq5blk3jBUlaGXaSUfvHz6J0n3/MTHguZ/jmVV1LS21NbmrPGleFh/SxBx0X1ULfAx1XgiIrGmj2xInxhBeIPU1ZkkAFZQOCBuAAAAkAMAnQEqEAATAD8RcrBQLCakorAIAYAiCUdwAxgA4Zqcevo6AAD+6veSC8Lf1P68vIZ7RHjQ2JteBJiUzTVwlpZtBoIAIgJykWp7WEBZb0LupLuKwgHPL2inIN30SB5IsoxvlI/uZ6UU6GKrDAA=",
          "outline": "39.2% 0.0%, 34.0% 6.1%, 26.8% 10.2%, 19.3% 14.1%, 16.3% 18.2%, 14.3% 22.2%, 12.9% 26.2%, 11.8% 30.3%, 11.0% 34.2%, 10.0% 38.3%, 9.2% 42.3%, 8.4% 46.3%, 7.7% 50.4%, 7.1% 54.3%, 6.4% 58.4%, 5.9% 62.4%, 5.4% 66.4%, 4.9% 70.4%, 4.5% 74.4%, 4.2% 78.4%, 3.8% 82.4%, 3.4% 86.4%, 3.2% 90.5%, 2.8% 97.5%, 96.1% 97.5%, 95.9% 90.5%, 95.8% 86.4%, 95.7% 82.4%, 95.4% 78.4%, 95.2% 74.4%, 95.0% 70.4%, 94.6% 66.4%, 94.1% 62.4%, 93.6% 58.4%, 93.0% 54.3%, 92.3% 50.4%, 91.6% 46.3%, 90.8% 42.3%, 90.1% 38.3%, 89.2% 34.2%, 88.2% 30.3%, 87.1% 26.2%, 85.8% 22.2%, 83.7% 18.2%, 80.7% 14.1%, 73.2% 10.2%, 66.0% 6.1%, 60.9% 0.0%",
          "alt": "Dunmo boxy leather jacket in chocolate, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g03-worn-714.webp",
            "srcSet": "/hangline/garments/g03-worn-480.webp 480w, /hangline/garments/g03-worn-714.webp 714w",
            "width": 714,
            "height": 1089,
            "lqip": "data:image/webp;base64,UklGRpYBAABXRUJQVlA4WAoAAAAQAAAADwAAFwAAQUxQSOgAAAARkGJr27JV9/N+uCYmQKN5ZQiQmQMDcE3a3bVps0Ryd3d3l1du4JzvG0NETAAAeAox0VAe/ise0HFy1Ago+QdI7iDJ5mQAEBXbaWmds3R98UpCUEljSNIY1iJEvE1j+F9j9kKARE33PzqbBGTT0NcwByii9tOsAnqCGA5DzdH6Wa564QdBHI+jsRjEcgEYofEzHAfqqP00m4BcHeBb5wKZDJwBxJW90P3jeFUUCQEu6egcLZcBEUm4oyNJy80QiCD+hpY3DzRcwz+xl9Tsn+A3FwEIos74xbxWfnESAkH4Eb+ZVcFPjkMBVlA4IIgAAADwAwCdASoQABgAPxFwsFAsJiSisAgBgCIJZQCdMoAA8Ir73FMRYLiAAP7aKV+Odzp42bE+fx+eZX+YAw980SXsEVezFbXbj1Xu21lP4NeknWgnY7/+aivOi39BquUvzyj1zfU9ZqByv5CCkoAtSGi53PzGz789hH9Ytl9MZhlxJlERxJaELwAA",
            "alt": "Dunmo boxy leather jacket in chocolate, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g03-back-722.webp",
            "srcSet": "/hangline/garments/g03-back-480.webp 480w, /hangline/garments/g03-back-722.webp 722w",
            "width": 722,
            "height": 856,
            "lqip": "data:image/webp;base64,UklGRlYBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSMQAAAARgFvbtmpl3/twd4nc3TVn0ABEZNoFgwKoxaEGYnd34u//v7s38qWFiJgAANbDyMPlKDyL/wZYCEqhecAAsOjal5yT9rphYEzZi3xK9PVdb2wW1hQlKTKiDWR52GEimc8jWOS9ySWjQnVAH5OKoq85YFGJZGRc68Cm4kqR0BZwqART+Do29lS+Ujh9V5R9yjG1Iu0NAZESKTonN9gdE0UqKTk+LM72dneODnWNzyxJ48PuFqmLgn63bak1nk3q2bY2g4wBVlA4IGwAAABwAwCdASoQABMAPxFysFAsJqSisAgBgCIJYw22ZIlI3v9tXQAA/oGuoP99YWDjVdw0yW6skxvLPChchCCEHC7yYZUoXr3P9JoUyN3y6fo9fls2Yn3jGyrNvudj381yqokxnwEqfkuLla2AAAA=",
            "alt": "Dunmo boxy leather jacket in chocolate, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g03-close-784.webp",
            "srcSet": "/hangline/garments/g03-close-480.webp 480w, /hangline/garments/g03-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAAAwBACdASoYABgAPwVurVArpqQisAwBcCCJZwAAcO48ZEA7mp5uG0ydEUAA/uyI+APJNcd58Ql6brK6wQOm8k3LU6JCdSgRP7NDFD0/xb6dV56MlqklC7uSJAAAAA==",
            "alt": "Dunmo boxy leather jacket in chocolate, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 1
          },
          {
            "label": "S",
            "stock": 3
          },
          {
            "label": "M",
            "stock": 4
          },
          {
            "label": "L",
            "stock": 2
          },
          {
            "label": "XL",
            "stock": 0
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 104,
          "length": 52,
          "sleeve": 60
        },
        {
          "size": "S",
          "chest": 110,
          "length": 54,
          "sleeve": 61
        },
        {
          "size": "M",
          "chest": 116,
          "length": 56,
          "sleeve": 62
        },
        {
          "size": "L",
          "chest": 122,
          "length": 58,
          "sleeve": 63
        },
        {
          "size": "XL",
          "chest": 128,
          "length": 60,
          "sleeve": 64
        }
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": [
      "a02",
      "a03"
    ],
    "standIn": "g03"
  },
  {
    "id": "g08",
    "slug": "lofta-cropped-puffer-3",
    "href": "/pieces/lofta-cropped-puffer-3",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRkoBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSL0AAAARgGJt2zLl+b6ZwbUTXSPVWQFJm1bqQHR3ZwUe3aE6rMOdb973Kd8/a4iICQBgImi7f+pExCAw94uUQniNTRt7VRF9HsswBrBYJ5VUctdaWJTSCUnqPysRCqOXjl6nUwhbXDLmEz4Yg+w3qk/5lwNUUBkorAZa6YIcO4Ge+PqAef7HswpsU2POK8Id4ICvDPziHnDBtejYyML88FR0j8fAtXQjcEGugFPWhxPD4XA4KdzFTaC8IRFeg+zGIgAAVlA4IGYAAADQAwCdASoQABIAPxFysFAsJqSisAgBgCIJZgCdAfwAmvxOYXdGXgAA/t70p7AT+PAlD66Z8eFvWhhBhDhRGVVK4Az7ybznYDUC1isw460387Jj67zf1j0fgPyB9iehKBXrElmSAAA=",
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "lqip": "data:image/webp;base64,UklGRrwBAABXRUJQVlA4WAoAAAAQAAAADwAAGAAAQUxQSPcAAAARkKNt27FH94dYJcukTe8NpEuXrMG2bdvm2J5pbds2P7538WENETEBcFcU+JTVsPMP7l+OVxU3IJEkMwAJgCSFNTy1LMt61RsNCZDlY/S8HSpJCpJp2A6hMRuqinZh0tW0N6HKOE/LzebTACD8E4WboJkAJFHQ02ImkEXLy2QhUELTzzDQ728H2PRj8RxwhsKLvApc4S/DzfzDh2rgffvYJwrHj4v2y8jQd9z7l67aRX6JwvLTSiEcQkw8X5cgqzk0HSbzAxVARS4Nfv5Eg81QAVWqoc4bN6hzUHKgmxpPX6DOebhMUePmIercgQIo2KDGyV3qPAoFAFZQOCCeAAAAUAQAnQEqEAAZAD8RcLBQLCYkorAIAYAiCWwAnTKEdwHQZM5/uaQtNn044AD+4MR+D9il4HUcsPVlMJnFiEoL11C4crtiqQpxLmXVRmB1ZpKTEkwA7cyeh7j7UaEV4yZy9sisTHRqiRzOW0zkqwFmjecq2agLDlDF9j9veTTqfHWlKtIB2I8Jv2SanPCe8t+qA2cM46e8Wcx4k8USAAA=",
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlQBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLEAAAARgJpt27LlfgV3ujOAQ6J6tsoAnt2S2wYkl0SC7K4LuEP87LnL9zJDREwAAGXR/v7YAqvgrCTJUsQqnT71F0VR9D2ZqRSgsUMKKeSu0jCooR+JiEQea2EsZsSXWF+WYJW6ZhgX8sEo5HsUJ4MioI6hK2Qz0Enf5bMPmPnfHLDyv1Vgj+LHB8J94Fje6PyRA+COHX1DIyOjoxO9/TwDNj9S4SzxloGUXFgn8lIBQMGpAAAAVlA4IHwAAADwAwCdASoQABIAPxFysFAsJqSisAgBgCIJZlTARhYhJWwHX3h2OIoAAP7rg3qm38VW1+E1jpqimW9ZHxPwC7PXL73by4MoBn6f1sW2It7lXmSFXTUnC2XF5b2ugRuHN6qVtE5zO5F1pfBJgiSEtI0RWtDwnlhDOCwgAAAA",
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAAAQBQCdASoYABgAPxF+tlWsJ6SjKAgBgCIJQBe6Ai+SB76M0agwbHXTLpxclQUL4e/gAP7V9wh7Wt1XoQG5QXlnN/InKE3ZY8F/DgmwydCCgo3h6FAN4nKwBLlNbXz1HQqlYxmnBqHw7gZ7pnkGJadCAOIV700pagomx++EQAA=",
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      },
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRlgBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSMYAAAARgFvbtmplP/sGITTg7hqRk1HAJ9fQ3SXS2DN395wCGNRgkXPfu2d/ryEiJgCA4aD3+WUAjoGkWf8ky5DQMEOT7+Jp/TGdbhiAiV1ShEJemiZMlFFpCkX/sxGWjWFRpJBUMg/bxC1dSejxyTCQ/kpNCknhVyZQLCJCidesB5rpxlGELsNAJ12SQpKKXcAclSRVXAZWUtsEjqiZQIvHY+CKnx4T//EMeNRjeRWV1fU1DeWb+go4ZROStnILKAunmVa8bWW0lAJWUDggbAAAAPADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6ZQAE5DN/55vOS9zgAA/tPevmAoNRpnAEnWocMaCmMldd68UYnIr0q83eel7PNChUgliDZlkyLFDSUoaS1pzX+eAh5IVXvwX0WbaNB34AAAAA==",
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "lqip": "data:image/webp;base64,UklGRroBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSPAAAAARgGLb2rLlvt+Pa3aHSRDJTIPE+hvuNHf35JLcIbm7OyOwz78bPmEKETEBgADivi2D2YAAIBBdfmdZlvXVlggBIYXs0vUjRkgByKVi2iyZDQiQsGUadDStt2Ag9peWE01mATk06KrTD+RT99IPDHgxuAys0XAzeSqw5+0xGGc0vbyFiytvr2HSP55CcOLtSsK+rrvp+gEwSs+jQGreME2byQV/JgD4qfHnmxo7ASAwoIYqry+pcTYgEAhALRUuLFPlEiRbK2W2DVHltlMPZVbUU+EOhG2EMkuqqfDQ5sMkZVaVU+UZYJujwvIKqnz0QQBWUDggpAAAALAEAJ0BKhAAGgA/EXCwUCwmJKKwCAGAIglAE6ZQjwM6IBZCX3TqoKmnPxF0qoAA9zzDexXo5gkfGGIDFs0fvW9AFXy7pNzj6LCVa6F/3SSa68UFDHxoeDaqb/sm0OsLMO8qZL3nhIPfAOhRM1q53zaTHuQonEGHbicZ2eraR8vTlNO/b/F8kX081qal29O+BZFCAHBqW4mQSUeYg0GM/1+DwAAA",
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlIBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLoAAAARgFtt2/LkeeNJJTi1V6Gjc5fWpaSO1tgGGQOHLaBzWMDd/fveB/tghYiYAADiR93eXRd8HjjLz0itBwSASGT2hNbqbb4YAnhkhbSkkgdRES9a+GZVVe0Lc/B5Macf+qvRXZ8gdkv7myoTQBeNOt+ZAWb47vrgArDGD5fhjk+2aVyWV8WF53/7SNS+ke9OKtsa+LxB584T+/vMdUMylUpmcrlU240dH+Eh3N5zTlSsT0rQ92tA8pu1+DdWUDggcgAAANADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6HEADk6jmn5Zs54AAD+Z4gcbIWuW8MULCuntazX3jQPQWvXGLxiZkzSr92vMUJ66MEzNrMkfNW/vf6/f6HIT+aFJDu90UiO3qGj09qFPdpIKPGKkRagAA==",
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRqwAAABXRUJQVlA4IKAAAABwBACdASoYABgAPxF2slGsJySiqA1RgCIJZQDA3A/Cq0Ap9zDQtDHqrFMOAAD9/M0nfvcTdoNwP+VpsU74Qk9BsA3l4R1Pd5ltxuR8dnIypIQy6DWiPmhQOh+2AJ/aEVPT0G8o/bTpf03/8YXO//+KTg2bXLCDYw2svYS29EDkSRX7fH/nZIVD7HpKoyjHZd8WbKU9LLJHaJbNNHJ1wAAA",
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 104,
          "length": 52,
          "sleeve": 60
        },
        {
          "size": "S",
          "chest": 110,
          "length": 54,
          "sleeve": 61
        },
        {
          "size": "M",
          "chest": 116,
          "length": 56,
          "sleeve": 62
        },
        {
          "size": "L",
          "chest": 122,
          "length": 58,
          "sleeve": 63
        },
        {
          "size": "XL",
          "chest": 128,
          "length": 60,
          "sleeve": 64
        }
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": [
      "a04",
      "a07"
    ],
    "standIn": "g01"
  },
  {
    "id": "g09",
    "slug": "fadel-oversized-denim-jacket-2",
    "href": "/pieces/fadel-oversized-denim-jacket-2",
    "name": "Fadel oversized denim jacket",
    "price": 119,
    "currency": "EUR",
    "description": "Light vintage wash, cut big through the body with a dropped shoulder.",
    "material": "100% cotton denim, 12 oz.",
    "care": "Machine wash cold, inside out.",
    "colourways": [
      {
        "name": "Light vintage",
        "swatch": "#9DB9D6",
        "photo": {
          "src": "/hangline/garments/g04-front-750.webp",
          "srcSet": "/hangline/garments/g04-front-480.webp 480w, /hangline/garments/g04-front-750.webp 750w",
          "width": 750,
          "height": 903,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 1.0033,
          "shadow": {
            "near": "/hangline/garments/g04-shadow-near.webp",
            "far": "/hangline/garments/g04-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSLoAAAARgJtt27HnfvHHqFLZSWW01iTpnClSmRvYmgJVSqez+eIOvvefISImAIBUqD48roSW+C+A9nvyoRMQAASqtknnyKVSCAiRdU3nSe94mSmExjA/GfnJHmiFfW+jjF+DQuIlXZTjiQZKLH2UpykEumkZtOwGemlChn3AZHwTwA5tyHIb4ogu5HiAtCv6kOdFSv4Lv02Yj9nVjnF/VjT5t5GJ+cmx0dmZ2QXamm5eIZz2xca09jYV08Hm5mRWUDggbAAAAPADAJ0BKhAAEwA/EXKwUCwmpKKwCAGAIgljAJ0ygAEtFbhJY0p1ogAA/LFvFuY9fFo9IrzYv5I1jiSHC6tZpxh2TShZqI53p2KkJ93cRi9bh2Uh12PAfTLlCy7NbSDXuIkpmM44BmL8MxAAAA==",
          "outline": "39.5% 0.0%, 35.1% 6.0%, 26.9% 10.1%, 19.1% 14.1%, 16.5% 18.1%, 14.4% 22.1%, 13.3% 26.1%, 11.9% 30.2%, 11.3% 34.2%, 10.4% 38.2%, 9.6% 42.2%, 8.8% 46.3%, 8.1% 50.3%, 7.3% 54.3%, 6.8% 58.4%, 6.1% 62.3%, 5.6% 66.4%, 5.1% 70.4%, 4.5% 74.4%, 4.1% 78.5%, 3.7% 82.5%, 3.5% 86.5%, 3.2% 90.5%, 3.1% 97.6%, 96.4% 97.6%, 96.3% 90.5%, 96.0% 86.5%, 95.9% 82.5%, 95.6% 78.5%, 95.3% 74.4%, 94.8% 70.4%, 94.4% 66.4%, 93.9% 62.3%, 93.2% 58.4%, 92.5% 54.3%, 91.9% 50.3%, 91.2% 46.3%, 90.4% 42.2%, 89.5% 38.2%, 88.5% 34.2%, 87.6% 30.2%, 86.5% 26.1%, 85.2% 22.1%, 83.2% 18.1%, 80.5% 14.1%, 72.8% 10.1%, 65.1% 6.0%, 60.4% 0.0%",
          "alt": "Fadel oversized denim jacket in light vintage, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g04-worn-675.webp",
            "srcSet": "/hangline/garments/g04-worn-480.webp 480w, /hangline/garments/g04-worn-675.webp 675w",
            "width": 675,
            "height": 1080,
            "lqip": "data:image/webp;base64,UklGRqoBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSPMAAAARkKtt2yFG7/wzJxCnz5UadaocgG3blZMOlW3btlF5jXJ7G4N38c8cQ0RMAAAIBUJAEZCrQCIQCagSAZ+x114uV9M+EAAEyr+RH9+S3yshIOBP6hZp6aQfhIYu6zdpWeRvqx+aojzQpNTkE0WB5zdaMovfvYFAmrQ1GQRkULfTWQg0OGsHppwY3AQOadiZvAFuaTp5LnBOw8ljBcP6T7ufxhSQS8epgN/cEi2JuXvtC6gIo/6fyQCogKYWyAwGK/+hjDoN8z9IKviLd2+o29XxJydv+Jthsnr+YOMRfzFS1sQfLF3hL0ZD+6+bP5g4xZ+MhwYAVlA4IJAAAAAQBACdASoQABoAPxFysFAsJqSisAgBgCIJQBOgMYObGM82vXOJS2EeAAD+WsSk9UbUGoSg/hfi1Mdw+hrSvoza5yHtNh7BKYI23ODNSwsVqVMszOo0fsIQuDAxdUXANoX0kIZ3ZMkHWLJCuRa3RZL9fA0G8P2qcl6LoKddCqjtO/ZgpzfUnwVB0y+KMpEYAAA=",
            "alt": "Fadel oversized denim jacket in light vintage, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g04-back-750.webp",
            "srcSet": "/hangline/garments/g04-back-480.webp 480w, /hangline/garments/g04-back-750.webp 750w",
            "width": 750,
            "height": 903,
            "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSM4AAAARkKNt27FH94dUto0KvTt7BdmC7b3YSZvSaVPatqaa7/2++x7PFiJiAgBYDoofLgrgWvjdAqrfpbsK/NG2U1elIJAWYm0LsLEmQykwmoADG4U0/D0w33Ngu+iVJ5GSURtcB6sy/KPhAhyEnCr4U6BjF8j3xd9FyuQCzfL/QNJXHTAkj6IoytMgMCvDvxpNALvyKYqifK0j7Io+/xroIjTtXaIoigz4nlqkb6++MZ7nGZ96Syi6ndvQX/f3TlIRGpnbXN86MN7dUpkdF4r/B1ZQOCBYAAAAUAMAnQEqEAATAD8RcrBQLCakorAIAYAiCWMAnQAj8ZFyEEwA/Gf+L7f2p9T9nvNZe0vMzM7OuZyrWZHWVc2+gZu9nr30Smm7NrimrfELA2JwY/CQSwAAAA==",
            "alt": "Fadel oversized denim jacket in light vintage, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g04-close-784.webp",
            "srcSet": "/hangline/garments/g04-close-480.webp 480w, /hangline/garments/g04-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRpgAAABXRUJQVlA4IIwAAADQBACdASoYABgAPvVmqFAqpaQit+gBUB6JQBibBNPRt+7UC+sAjjpBFHkOFeBW8AD9za9pygfChet5x3NATdh3oaNPsskr7KHNuE9yv8f2V3WaXlrhQVbyya3fuqfHq/al+tPTdb+VMrzvTDUP26uiWmIkmfctZC2ctaryAFuVGJDU9Zum58MGUoAAAA==",
            "alt": "Fadel oversized denim jacket in light vintage, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 4
          },
          {
            "label": "S",
            "stock": 0
          },
          {
            "label": "M",
            "stock": 6
          },
          {
            "label": "L",
            "stock": 5
          },
          {
            "label": "XL",
            "stock": 3
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 116,
          "length": 66,
          "sleeve": 56
        },
        {
          "size": "S",
          "chest": 122,
          "length": 68,
          "sleeve": 57
        },
        {
          "size": "M",
          "chest": 128,
          "length": 70,
          "sleeve": 58
        },
        {
          "size": "L",
          "chest": 134,
          "length": 72,
          "sleeve": 59
        },
        {
          "size": "XL",
          "chest": 140,
          "length": 74,
          "sleeve": 60
        }
      ],
      "fitNote": "Cut big on purpose: size down one for a regular fit."
    },
    "wearWith": [
      "a01",
      "a03"
    ],
    "standIn": "g04"
  },
  {
    "id": "g10",
    "slug": "brecken-varsity-jacket-3",
    "href": "/pieces/brecken-varsity-jacket-3",
    "name": "Brecken varsity jacket",
    "price": 189,
    "currency": "EUR",
    "description": "Felted wool body, smooth cream sleeves and striped ribbing, closed with plain snaps.",
    "material": "Wool blend body, polyurethane-coated cotton sleeves, rib-knit trims.",
    "care": "Dry clean only.",
    "colourways": [
      {
        "name": "Forest and cream",
        "swatch": "#1E3B2E",
        "photo": {
          "src": "/hangline/garments/g02-front-760.webp",
          "srcSet": "/hangline/garments/g02-front-480.webp 480w, /hangline/garments/g02-front-760.webp 760w",
          "width": 760,
          "height": 924,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 1.0267,
          "shadow": {
            "near": "/hangline/garments/g02-shadow-near.webp",
            "far": "/hangline/garments/g02-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRm4BAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSMgAAAARgFvbtmplP/m4hp/I3SHyzN0yiEhphdALYFABg8hpwN0hcvf3ztnYfTVExAQAcGxkr25kwLHx1wY69smdJsAGYKF2hRQh5ythwbHKPPpCivCzwnJcjPOD/35wEi5Chyr/iR64QLEqjSp5wCA9k8cBYCTYMDBH3+RzBhEHFJNw0w7fU03Ky+RCL9hLah2VQb8KmkmKqKqKeKrlvdxfoHH6g+X1Mjt0cHLz9nZ1sdP/8JqaxSlERCamhOOjgYcrJ7avzILRam+zAFZQOCCAAAAAkAMAnQEqEAATAD8RcrBQLCakorAIAYAiCWMAuwAS87pu7ARHMAD+u2V3qCz1WGLGWRhaCWlww9tRXC/1SDdug+0aUPEgksfC1eiPbNFdEoV0qwJOM4qFHmtzEB+0VH7zOsjBKCgWomGTlL04/U/7WP93OOLH+dwIFq5JGx3AAAA=",
          "outline": "40.2% 0.0%, 35.4% 6.0%, 25.8% 10.1%, 18.5% 14.1%, 15.1% 18.1%, 13.4% 22.1%, 12.0% 26.1%, 10.8% 30.1%, 9.6% 34.1%, 8.4% 38.2%, 7.5% 42.3%, 6.7% 46.3%, 5.8% 50.3%, 5.2% 54.3%, 4.6% 58.3%, 4.1% 62.4%, 3.7% 66.4%, 3.5% 70.4%, 3.3% 74.4%, 3.1% 78.4%, 3.1% 82.4%, 3.0% 86.5%, 3.9% 90.5%, 4.1% 97.5%, 94.5% 97.5%, 94.9% 90.5%, 95.9% 86.5%, 96.1% 82.4%, 96.1% 78.4%, 96.1% 74.4%, 95.9% 70.4%, 95.7% 66.4%, 95.4% 62.4%, 95.0% 58.3%, 94.4% 54.3%, 93.7% 50.3%, 93.0% 46.3%, 92.1% 42.3%, 91.2% 38.2%, 90.1% 34.1%, 89.0% 30.1%, 87.8% 26.1%, 86.3% 22.1%, 84.6% 18.1%, 81.5% 14.1%, 74.0% 10.1%, 64.5% 6.0%, 59.6% 0.0%",
          "alt": "Brecken varsity jacket in forest and cream, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g02-worn-668.webp",
            "srcSet": "/hangline/garments/g02-worn-480.webp 480w, /hangline/garments/g02-worn-668.webp 668w",
            "width": 668,
            "height": 1072,
            "lqip": "data:image/webp;base64,UklGRqoBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSO0AAAARkKNt27FH94egZO3OWkDaHOnSmaVT2bat3qhsdlafLWDm1/u+9+D7vjVExAQAgG4CgKHD2gAanh47AMNCQ8y4IDkXh/91NP2QUpLe6UBNM5FJ+kjSJ1kD08Sq9NLSJ26hI+CT0krxKwyIVYq2kulANoWdj2VAL31OFoANCjvBI+DOieSbjntKRxruKJw8ArdOBG+AXWenwAp9dj7OAlkUdpIZQLJSNkp5IoFwUllJ/gqCjolfUtHtpRLfrdBhYoYeXn7Qw1GYgKmP0MWpPbo5qP+HYbpYME0X+2HRSzfTaulik1U7vYwspYsVMAEAVlA4IJYAAABwBACdASoQABoAPxFwsFAsJiSisAgBgCIJYwC7AdwN3BsqB9mmv1W/YxGqAAD+cx4nC1C11yyg7s2/Qu1ZBoyUCYxCFAnAUnO70PFqYB4SGwlca5Nea0hOPgOavz+80id7K7k6Da6JI5klgpYlxoX+gChxsQdW5hcyZaGg5Tl7MZ5yAdVAdyWNfpzSwhOU70rIZMIXAAA=",
            "alt": "Brecken varsity jacket in forest and cream, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g02-back-760.webp",
            "srcSet": "/hangline/garments/g02-back-480.webp 480w, /hangline/garments/g02-back-760.webp 760w",
            "width": 760,
            "height": 924,
            "lqip": "data:image/webp;base64,UklGRnABAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSNUAAAARgGPb2rHn+fT/K+lT2XY627ZRZzCpVGYaNmvbtv2998ZjiIgJEBFDl+j9eR8xDPmpi1Tskov5IrqI6JI4RSpFjiWIJroW+cYPRSibbzGabkonXwECeGWPmJq1AfsHYWPd1CQcP4mfKkSkjR8gCAIfbBLp5Dv+fGeHyAhtEATBD/aJY5MKfyqumO63BAmCoOKFW7RN/JMvQekESBAEFRFfTNBWv9okE6p4MMc/h56ZlIGB9o3N3f39ve3V+tP3YH/2isNyOJ0OS5PNB1eX7BBN/tQSMwwAVlA4IHQAAADwAwCdASoQABMAPxFysVAsJqSisAgBgCIJYwC7ACB9F5tyaUHqW2oAAP7NFPPTueeb0YoV3uBaW4vfQrwCbwAsa8nl3nRX1IbovXJk0M4C+msGbIOZ1HmtzEB9fb8Jl/Q/vvcQ51Wjl2PLuwBJd90X3zAAAA==",
            "alt": "Brecken varsity jacket in forest and cream, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g02-close-960.webp",
            "srcSet": "/hangline/garments/g02-close-480.webp 480w, /hangline/garments/g02-close-960.webp 960w, /hangline/garments/g02-close-1024.webp 1024w",
            "width": 1024,
            "height": 1024,
            "lqip": "data:image/webp;base64,UklGRogAAABXRUJQVlA4IHwAAABwBQCdASoYABgAPxFqs1AsJaSisBgMAYAiCWMAxnxX9SkwZuA3Xs71S9HcbhPh/2DGrlYAAP7ujrFl6mu3jEB56MGBk8ByYKJ/2XJlTFPjzOMiPEtNiWKjkEQJ7EZ0zjIzZQfscLDcbY5TQ74oAu7dpwGCJOxGSKEwAAAA",
            "alt": "Brecken varsity jacket in forest and cream, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 2
          },
          {
            "label": "S",
            "stock": 5
          },
          {
            "label": "M",
            "stock": 7
          },
          {
            "label": "L",
            "stock": 0
          },
          {
            "label": "XL",
            "stock": 1
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 100,
          "length": 64,
          "sleeve": 61
        },
        {
          "size": "S",
          "chest": 106,
          "length": 66,
          "sleeve": 62
        },
        {
          "size": "M",
          "chest": 112,
          "length": 68,
          "sleeve": 63
        },
        {
          "size": "L",
          "chest": 118,
          "length": 70,
          "sleeve": 64
        },
        {
          "size": "XL",
          "chest": 124,
          "length": 72,
          "sleeve": 65
        }
      ],
      "fitNote": "True to size, with room for a hoodie underneath."
    },
    "wearWith": [
      "a04",
      "a02"
    ],
    "standIn": "g02"
  },
  {
    "id": "g11",
    "slug": "lofta-cropped-puffer-4",
    "href": "/pieces/lofta-cropped-puffer-4",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRlgBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSMYAAAARgFvbtmplP/sGITTg7hqRk1HAJ9fQ3SXS2DN395wCGNRgkXPfu2d/ryEiJgCA4aD3+WUAjoGkWf8ky5DQMEOT7+Jp/TGdbhiAiV1ShEJemiZMlFFpCkX/sxGWjWFRpJBUMg/bxC1dSejxyTCQ/kpNCknhVyZQLCJCidesB5rpxlGELsNAJ12SQpKKXcAclSRVXAZWUtsEjqiZQIvHY+CKnx4T//EMeNRjeRWV1fU1DeWb+go4ZROStnILKAunmVa8bWW0lAJWUDggbAAAAPADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6ZQAE5DN/55vOS9zgAA/tPevmAoNRpnAEnWocMaCmMldd68UYnIr0q83eel7PNChUgliDZlkyLFDSUoaS1pzX+eAh5IVXvwX0WbaNB34AAAAA==",
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "lqip": "data:image/webp;base64,UklGRroBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSPAAAAARgGLb2rLlvt+Pa3aHSRDJTIPE+hvuNHf35JLcIbm7OyOwz78bPmEKETEBgADivi2D2YAAIBBdfmdZlvXVlggBIYXs0vUjRkgByKVi2iyZDQiQsGUadDStt2Ag9peWE01mATk06KrTD+RT99IPDHgxuAys0XAzeSqw5+0xGGc0vbyFiytvr2HSP55CcOLtSsK+rrvp+gEwSs+jQGreME2byQV/JgD4qfHnmxo7ASAwoIYqry+pcTYgEAhALRUuLFPlEiRbK2W2DVHltlMPZVbUU+EOhG2EMkuqqfDQ5sMkZVaVU+UZYJujwvIKqnz0QQBWUDggpAAAALAEAJ0BKhAAGgA/EXCwUCwmJKKwCAGAIglAE6ZQjwM6IBZCX3TqoKmnPxF0qoAA9zzDexXo5gkfGGIDFs0fvW9AFXy7pNzj6LCVa6F/3SSa68UFDHxoeDaqb/sm0OsLMO8qZL3nhIPfAOhRM1q53zaTHuQonEGHbicZ2eraR8vTlNO/b/F8kX081qal29O+BZFCAHBqW4mQSUeYg0GM/1+DwAAA",
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlIBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLoAAAARgFtt2/LkeeNJJTi1V6Gjc5fWpaSO1tgGGQOHLaBzWMDd/fveB/tghYiYAADiR93eXRd8HjjLz0itBwSASGT2hNbqbb4YAnhkhbSkkgdRES9a+GZVVe0Lc/B5Macf+qvRXZ8gdkv7myoTQBeNOt+ZAWb47vrgArDGD5fhjk+2aVyWV8WF53/7SNS+ke9OKtsa+LxB584T+/vMdUMylUpmcrlU240dH+Eh3N5zTlSsT0rQ92tA8pu1+DdWUDggcgAAANADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6HEADk6jmn5Zs54AAD+Z4gcbIWuW8MULCuntazX3jQPQWvXGLxiZkzSr92vMUJ66MEzNrMkfNW/vf6/f6HIT+aFJDu90UiO3qGj09qFPdpIKPGKkRagAA==",
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRqwAAABXRUJQVlA4IKAAAABwBACdASoYABgAPxF2slGsJySiqA1RgCIJZQDA3A/Cq0Ap9zDQtDHqrFMOAAD9/M0nfvcTdoNwP+VpsU74Qk9BsA3l4R1Pd5ltxuR8dnIypIQy6DWiPmhQOh+2AJ/aEVPT0G8o/bTpf03/8YXO//+KTg2bXLCDYw2svYS29EDkSRX7fH/nZIVD7HpKoyjHZd8WbKU9LLJHaJbNNHJ1wAAA",
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      },
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRkoBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSL0AAAARgGJt2zLl+b6ZwbUTXSPVWQFJm1bqQHR3ZwUe3aE6rMOdb973Kd8/a4iICQBgImi7f+pExCAw94uUQniNTRt7VRF9HsswBrBYJ5VUctdaWJTSCUnqPysRCqOXjl6nUwhbXDLmEz4Yg+w3qk/5lwNUUBkorAZa6YIcO4Ge+PqAef7HswpsU2POK8Id4ICvDPziHnDBtejYyML88FR0j8fAtXQjcEGugFPWhxPD4XA4KdzFTaC8IRFeg+zGIgAAVlA4IGYAAADQAwCdASoQABIAPxFysFAsJqSisAgBgCIJZgCdAfwAmvxOYXdGXgAA/t70p7AT+PAlD66Z8eFvWhhBhDhRGVVK4Az7ybznYDUC1isw460387Jj67zf1j0fgPyB9iehKBXrElmSAAA=",
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "lqip": "data:image/webp;base64,UklGRrwBAABXRUJQVlA4WAoAAAAQAAAADwAAGAAAQUxQSPcAAAARkKNt27FH94dYJcukTe8NpEuXrMG2bdvm2J5pbds2P7538WENETEBcFcU+JTVsPMP7l+OVxU3IJEkMwAJgCSFNTy1LMt61RsNCZDlY/S8HSpJCpJp2A6hMRuqinZh0tW0N6HKOE/LzebTACD8E4WboJkAJFHQ02ImkEXLy2QhUELTzzDQ728H2PRj8RxwhsKLvApc4S/DzfzDh2rgffvYJwrHj4v2y8jQd9z7l67aRX6JwvLTSiEcQkw8X5cgqzk0HSbzAxVARS4Nfv5Eg81QAVWqoc4bN6hzUHKgmxpPX6DOebhMUePmIercgQIo2KDGyV3qPAoFAFZQOCCeAAAAUAQAnQEqEAAZAD8RcLBQLCYkorAIAYAiCWwAnTKEdwHQZM5/uaQtNn044AD+4MR+D9il4HUcsPVlMJnFiEoL11C4crtiqQpxLmXVRmB1ZpKTEkwA7cyeh7j7UaEV4yZy9sisTHRqiRzOW0zkqwFmjecq2agLDlDF9j9veTTqfHWlKtIB2I8Jv2SanPCe8t+qA2cM46e8Wcx4k8USAAA=",
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlQBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLEAAAARgJpt27LlfgV3ujOAQ6J6tsoAnt2S2wYkl0SC7K4LuEP87LnL9zJDREwAAGXR/v7YAqvgrCTJUsQqnT71F0VR9D2ZqRSgsUMKKeSu0jCooR+JiEQea2EsZsSXWF+WYJW6ZhgX8sEo5HsUJ4MioI6hK2Qz0Enf5bMPmPnfHLDyv1Vgj+LHB8J94Fje6PyRA+COHX1DIyOjoxO9/TwDNj9S4SzxloGUXFgn8lIBQMGpAAAAVlA4IHwAAADwAwCdASoQABIAPxFysFAsJqSisAgBgCIJZlTARhYhJWwHX3h2OIoAAP7rg3qm38VW1+E1jpqimW9ZHxPwC7PXL73by4MoBn6f1sW2It7lXmSFXTUnC2XF5b2ugRuHN6qVtE5zO5F1pfBJgiSEtI0RWtDwnlhDOCwgAAAA",
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAAAQBQCdASoYABgAPxF+tlWsJ6SjKAgBgCIJQBe6Ai+SB76M0agwbHXTLpxclQUL4e/gAP7V9wh7Wt1XoQG5QXlnN/InKE3ZY8F/DgmwydCCgo3h6FAN4nKwBLlNbXz1HQqlYxmnBqHw7gZ7pnkGJadCAOIV700pagomx++EQAA=",
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 104,
          "length": 52,
          "sleeve": 60
        },
        {
          "size": "S",
          "chest": 110,
          "length": 54,
          "sleeve": 61
        },
        {
          "size": "M",
          "chest": 116,
          "length": 56,
          "sleeve": 62
        },
        {
          "size": "L",
          "chest": 122,
          "length": 58,
          "sleeve": 63
        },
        {
          "size": "XL",
          "chest": 128,
          "length": 60,
          "sleeve": 64
        }
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": [
      "a04",
      "a07"
    ],
    "standIn": "g01"
  },
  {
    "id": "g12",
    "slug": "dunmo-boxy-leather-jacket-3",
    "href": "/pieces/dunmo-boxy-leather-jacket-3",
    "name": "Dunmo boxy leather jacket",
    "price": 249,
    "currency": "EUR",
    "description": "A short, square cut in soft leather, with a wide collar and two flap pockets.",
    "material": "Lamb leather, cotton lining.",
    "care": "Specialist leather clean only.",
    "colourways": [
      {
        "name": "Chocolate",
        "swatch": "#4A3226",
        "photo": {
          "src": "/hangline/garments/g03-front-722.webp",
          "srcSet": "/hangline/garments/g03-front-480.webp 480w, /hangline/garments/g03-front-722.webp 722w",
          "width": 722,
          "height": 856,
          "hook": [
            0.5,
            0.0023
          ],
          "size": 0.9511,
          "shadow": {
            "near": "/hangline/garments/g03-shadow-near.webp",
            "far": "/hangline/garments/g03-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRlwBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSMcAAAARgF3btrFn3/PFtp5s2zYfVUYa+JNWkgaSCtyAS7DNe8/+XUNETAAA8dB1fNELTxBqgKUP8msZMAAMKrZJ58idahiIKbyhU1Id74uMxMLHH4b94TpiBQdqw1k9giD1gRpO+ZQONFEZUdkKLNFG+ucq4ON/NBvAZnRbwC5tJMtdyAWtaoiq5blk3jBUlaGXaSUfvHz6J0n3/MTHguZ/jmVV1LS21NbmrPGleFh/SxBx0X1ULfAx1XgiIrGmj2xInxhBeIPU1ZkkAFZQOCBuAAAAkAMAnQEqEAATAD8RcrBQLCakorAIAYAiCUdwAxgA4Zqcevo6AAD+6veSC8Lf1P68vIZ7RHjQ2JteBJiUzTVwlpZtBoIAIgJykWp7WEBZb0LupLuKwgHPL2inIN30SB5IsoxvlI/uZ6UU6GKrDAA=",
          "outline": "39.2% 0.0%, 34.0% 6.1%, 26.8% 10.2%, 19.3% 14.1%, 16.3% 18.2%, 14.3% 22.2%, 12.9% 26.2%, 11.8% 30.3%, 11.0% 34.2%, 10.0% 38.3%, 9.2% 42.3%, 8.4% 46.3%, 7.7% 50.4%, 7.1% 54.3%, 6.4% 58.4%, 5.9% 62.4%, 5.4% 66.4%, 4.9% 70.4%, 4.5% 74.4%, 4.2% 78.4%, 3.8% 82.4%, 3.4% 86.4%, 3.2% 90.5%, 2.8% 97.5%, 96.1% 97.5%, 95.9% 90.5%, 95.8% 86.4%, 95.7% 82.4%, 95.4% 78.4%, 95.2% 74.4%, 95.0% 70.4%, 94.6% 66.4%, 94.1% 62.4%, 93.6% 58.4%, 93.0% 54.3%, 92.3% 50.4%, 91.6% 46.3%, 90.8% 42.3%, 90.1% 38.3%, 89.2% 34.2%, 88.2% 30.3%, 87.1% 26.2%, 85.8% 22.2%, 83.7% 18.2%, 80.7% 14.1%, 73.2% 10.2%, 66.0% 6.1%, 60.9% 0.0%",
          "alt": "Dunmo boxy leather jacket in chocolate, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g03-worn-714.webp",
            "srcSet": "/hangline/garments/g03-worn-480.webp 480w, /hangline/garments/g03-worn-714.webp 714w",
            "width": 714,
            "height": 1089,
            "lqip": "data:image/webp;base64,UklGRpYBAABXRUJQVlA4WAoAAAAQAAAADwAAFwAAQUxQSOgAAAARkGJr27JV9/N+uCYmQKN5ZQiQmQMDcE3a3bVps0Ryd3d3l1du4JzvG0NETAAAeAox0VAe/ise0HFy1Ago+QdI7iDJ5mQAEBXbaWmds3R98UpCUEljSNIY1iJEvE1j+F9j9kKARE33PzqbBGTT0NcwByii9tOsAnqCGA5DzdH6Wa564QdBHI+jsRjEcgEYofEzHAfqqP00m4BcHeBb5wKZDJwBxJW90P3jeFUUCQEu6egcLZcBEUm4oyNJy80QiCD+hpY3DzRcwz+xl9Tsn+A3FwEIos74xbxWfnESAkH4Eb+ZVcFPjkMBVlA4IIgAAADwAwCdASoQABgAPxFwsFAsJiSisAgBgCIJZQCdMoAA8Ir73FMRYLiAAP7aKV+Odzp42bE+fx+eZX+YAw980SXsEVezFbXbj1Xu21lP4NeknWgnY7/+aivOi39BquUvzyj1zfU9ZqByv5CCkoAtSGi53PzGz789hH9Ytl9MZhlxJlERxJaELwAA",
            "alt": "Dunmo boxy leather jacket in chocolate, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g03-back-722.webp",
            "srcSet": "/hangline/garments/g03-back-480.webp 480w, /hangline/garments/g03-back-722.webp 722w",
            "width": 722,
            "height": 856,
            "lqip": "data:image/webp;base64,UklGRlYBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSMQAAAARgFvbtmpl3/twd4nc3TVn0ABEZNoFgwKoxaEGYnd34u//v7s38qWFiJgAANbDyMPlKDyL/wZYCEqhecAAsOjal5yT9rphYEzZi3xK9PVdb2wW1hQlKTKiDWR52GEimc8jWOS9ySWjQnVAH5OKoq85YFGJZGRc68Cm4kqR0BZwqART+Do29lS+Ujh9V5R9yjG1Iu0NAZESKTonN9gdE0UqKTk+LM72dneODnWNzyxJ48PuFqmLgn63bak1nk3q2bY2g4wBVlA4IGwAAABwAwCdASoQABMAPxFysFAsJqSisAgBgCIJYw22ZIlI3v9tXQAA/oGuoP99YWDjVdw0yW6skxvLPChchCCEHC7yYZUoXr3P9JoUyN3y6fo9fls2Yn3jGyrNvudj381yqokxnwEqfkuLla2AAAA=",
            "alt": "Dunmo boxy leather jacket in chocolate, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g03-close-784.webp",
            "srcSet": "/hangline/garments/g03-close-480.webp 480w, /hangline/garments/g03-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAAAwBACdASoYABgAPwVurVArpqQisAwBcCCJZwAAcO48ZEA7mp5uG0ydEUAA/uyI+APJNcd58Ql6brK6wQOm8k3LU6JCdSgRP7NDFD0/xb6dV56MlqklC7uSJAAAAA==",
            "alt": "Dunmo boxy leather jacket in chocolate, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 1
          },
          {
            "label": "S",
            "stock": 3
          },
          {
            "label": "M",
            "stock": 4
          },
          {
            "label": "L",
            "stock": 2
          },
          {
            "label": "XL",
            "stock": 0
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 104,
          "length": 52,
          "sleeve": 60
        },
        {
          "size": "S",
          "chest": 110,
          "length": 54,
          "sleeve": 61
        },
        {
          "size": "M",
          "chest": 116,
          "length": 56,
          "sleeve": 62
        },
        {
          "size": "L",
          "chest": 122,
          "length": 58,
          "sleeve": 63
        },
        {
          "size": "XL",
          "chest": 128,
          "length": 60,
          "sleeve": 64
        }
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": [
      "a02",
      "a03"
    ],
    "standIn": "g03"
  },
  {
    "id": "g13",
    "slug": "fadel-oversized-denim-jacket-3",
    "href": "/pieces/fadel-oversized-denim-jacket-3",
    "name": "Fadel oversized denim jacket",
    "price": 119,
    "currency": "EUR",
    "description": "Light vintage wash, cut big through the body with a dropped shoulder.",
    "material": "100% cotton denim, 12 oz.",
    "care": "Machine wash cold, inside out.",
    "colourways": [
      {
        "name": "Light vintage",
        "swatch": "#9DB9D6",
        "photo": {
          "src": "/hangline/garments/g04-front-750.webp",
          "srcSet": "/hangline/garments/g04-front-480.webp 480w, /hangline/garments/g04-front-750.webp 750w",
          "width": 750,
          "height": 903,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 1.0033,
          "shadow": {
            "near": "/hangline/garments/g04-shadow-near.webp",
            "far": "/hangline/garments/g04-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSLoAAAARgJtt27HnfvHHqFLZSWW01iTpnClSmRvYmgJVSqez+eIOvvefISImAIBUqD48roSW+C+A9nvyoRMQAASqtknnyKVSCAiRdU3nSe94mSmExjA/GfnJHmiFfW+jjF+DQuIlXZTjiQZKLH2UpykEumkZtOwGemlChn3AZHwTwA5tyHIb4ogu5HiAtCv6kOdFSv4Lv02Yj9nVjnF/VjT5t5GJ+cmx0dmZ2QXamm5eIZz2xca09jYV08Hm5mRWUDggbAAAAPADAJ0BKhAAEwA/EXKwUCwmpKKwCAGAIgljAJ0ygAEtFbhJY0p1ogAA/LFvFuY9fFo9IrzYv5I1jiSHC6tZpxh2TShZqI53p2KkJ93cRi9bh2Uh12PAfTLlCy7NbSDXuIkpmM44BmL8MxAAAA==",
          "outline": "39.5% 0.0%, 35.1% 6.0%, 26.9% 10.1%, 19.1% 14.1%, 16.5% 18.1%, 14.4% 22.1%, 13.3% 26.1%, 11.9% 30.2%, 11.3% 34.2%, 10.4% 38.2%, 9.6% 42.2%, 8.8% 46.3%, 8.1% 50.3%, 7.3% 54.3%, 6.8% 58.4%, 6.1% 62.3%, 5.6% 66.4%, 5.1% 70.4%, 4.5% 74.4%, 4.1% 78.5%, 3.7% 82.5%, 3.5% 86.5%, 3.2% 90.5%, 3.1% 97.6%, 96.4% 97.6%, 96.3% 90.5%, 96.0% 86.5%, 95.9% 82.5%, 95.6% 78.5%, 95.3% 74.4%, 94.8% 70.4%, 94.4% 66.4%, 93.9% 62.3%, 93.2% 58.4%, 92.5% 54.3%, 91.9% 50.3%, 91.2% 46.3%, 90.4% 42.2%, 89.5% 38.2%, 88.5% 34.2%, 87.6% 30.2%, 86.5% 26.1%, 85.2% 22.1%, 83.2% 18.1%, 80.5% 14.1%, 72.8% 10.1%, 65.1% 6.0%, 60.4% 0.0%",
          "alt": "Fadel oversized denim jacket in light vintage, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g04-worn-675.webp",
            "srcSet": "/hangline/garments/g04-worn-480.webp 480w, /hangline/garments/g04-worn-675.webp 675w",
            "width": 675,
            "height": 1080,
            "lqip": "data:image/webp;base64,UklGRqoBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSPMAAAARkKtt2yFG7/wzJxCnz5UadaocgG3blZMOlW3btlF5jXJ7G4N38c8cQ0RMAAAIBUJAEZCrQCIQCagSAZ+x114uV9M+EAAEyr+RH9+S3yshIOBP6hZp6aQfhIYu6zdpWeRvqx+aojzQpNTkE0WB5zdaMovfvYFAmrQ1GQRkULfTWQg0OGsHppwY3AQOadiZvAFuaTp5LnBOw8ljBcP6T7ufxhSQS8epgN/cEi2JuXvtC6gIo/6fyQCogKYWyAwGK/+hjDoN8z9IKviLd2+o29XxJydv+Jthsnr+YOMRfzFS1sQfLF3hL0ZD+6+bP5g4xZ+MhwYAVlA4IJAAAAAQBACdASoQABoAPxFysFAsJqSisAgBgCIJQBOgMYObGM82vXOJS2EeAAD+WsSk9UbUGoSg/hfi1Mdw+hrSvoza5yHtNh7BKYI23ODNSwsVqVMszOo0fsIQuDAxdUXANoX0kIZ3ZMkHWLJCuRa3RZL9fA0G8P2qcl6LoKddCqjtO/ZgpzfUnwVB0y+KMpEYAAA=",
            "alt": "Fadel oversized denim jacket in light vintage, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g04-back-750.webp",
            "srcSet": "/hangline/garments/g04-back-480.webp 480w, /hangline/garments/g04-back-750.webp 750w",
            "width": 750,
            "height": 903,
            "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAAEgAAQUxQSM4AAAARkKNt27FH94dUto0KvTt7BdmC7b3YSZvSaVPatqaa7/2++x7PFiJiAgBYDoofLgrgWvjdAqrfpbsK/NG2U1elIJAWYm0LsLEmQykwmoADG4U0/D0w33Ngu+iVJ5GSURtcB6sy/KPhAhyEnCr4U6BjF8j3xd9FyuQCzfL/QNJXHTAkj6IoytMgMCvDvxpNALvyKYqifK0j7Io+/xroIjTtXaIoigz4nlqkb6++MZ7nGZ96Syi6ndvQX/f3TlIRGpnbXN86MN7dUpkdF4r/B1ZQOCBYAAAAUAMAnQEqEAATAD8RcrBQLCakorAIAYAiCWMAnQAj8ZFyEEwA/Gf+L7f2p9T9nvNZe0vMzM7OuZyrWZHWVc2+gZu9nr30Smm7NrimrfELA2JwY/CQSwAAAA==",
            "alt": "Fadel oversized denim jacket in light vintage, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g04-close-784.webp",
            "srcSet": "/hangline/garments/g04-close-480.webp 480w, /hangline/garments/g04-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRpgAAABXRUJQVlA4IIwAAADQBACdASoYABgAPvVmqFAqpaQit+gBUB6JQBibBNPRt+7UC+sAjjpBFHkOFeBW8AD9za9pygfChet5x3NATdh3oaNPsskr7KHNuE9yv8f2V3WaXlrhQVbyya3fuqfHq/al+tPTdb+VMrzvTDUP26uiWmIkmfctZC2ctaryAFuVGJDU9Zum58MGUoAAAA==",
            "alt": "Fadel oversized denim jacket in light vintage, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 4
          },
          {
            "label": "S",
            "stock": 0
          },
          {
            "label": "M",
            "stock": 6
          },
          {
            "label": "L",
            "stock": 5
          },
          {
            "label": "XL",
            "stock": 3
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 116,
          "length": 66,
          "sleeve": 56
        },
        {
          "size": "S",
          "chest": 122,
          "length": 68,
          "sleeve": 57
        },
        {
          "size": "M",
          "chest": 128,
          "length": 70,
          "sleeve": 58
        },
        {
          "size": "L",
          "chest": 134,
          "length": 72,
          "sleeve": 59
        },
        {
          "size": "XL",
          "chest": 140,
          "length": 74,
          "sleeve": 60
        }
      ],
      "fitNote": "Cut big on purpose: size down one for a regular fit."
    },
    "wearWith": [
      "a01",
      "a03"
    ],
    "standIn": "g04"
  },
  {
    "id": "g14",
    "slug": "lofta-cropped-puffer-5",
    "href": "/pieces/lofta-cropped-puffer-5",
    "name": "Lofta cropped puffer",
    "price": 149,
    "currency": "EUR",
    "description": "Waist-length and boxy, with wide baffles and a stand collar that zips right up.",
    "material": "Glossy recycled nylon shell, recycled polyester fill.",
    "care": "Machine wash cold, tumble dry low with two clean tennis balls.",
    "colourways": [
      {
        "name": "Butter",
        "swatch": "#E9D98A",
        "photo": {
          "src": "/hangline/garments/g01-front-798.webp",
          "srcSet": "/hangline/garments/g01-front-480.webp 480w, /hangline/garments/g01-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01-shadow-near.webp",
            "far": "/hangline/garments/g01-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRkoBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSL0AAAARgGJt2zLl+b6ZwbUTXSPVWQFJm1bqQHR3ZwUe3aE6rMOdb973Kd8/a4iICQBgImi7f+pExCAw94uUQniNTRt7VRF9HsswBrBYJ5VUctdaWJTSCUnqPysRCqOXjl6nUwhbXDLmEz4Yg+w3qk/5lwNUUBkorAZa6YIcO4Ge+PqAef7HswpsU2POK8Id4ICvDPziHnDBtejYyML88FR0j8fAtXQjcEGugFPWhxPD4XA4KdzFTaC8IRFeg+zGIgAAVlA4IGYAAADQAwCdASoQABIAPxFysFAsJqSisAgBgCIJZgCdAfwAmvxOYXdGXgAA/t70p7AT+PAlD66Z8eFvWhhBhDhRGVVK4Az7ybznYDUC1isw460387Jj67zf1j0fgPyB9iehKBXrElmSAAA=",
          "outline": "37.9% 0.0%, 36.3% 6.1%, 30.4% 10.1%, 22.4% 14.0%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.1%, 14.0% 30.1%, 12.6% 34.2%, 11.5% 38.2%, 10.6% 42.2%, 9.7% 46.2%, 9.0% 50.2%, 8.4% 54.2%, 7.8% 58.2%, 7.3% 62.2%, 6.8% 66.3%, 6.6% 70.3%, 6.3% 74.3%, 6.1% 78.3%, 5.8% 82.4%, 5.8% 86.3%, 5.8% 90.3%, 6.6% 97.5%, 93.1% 97.5%, 93.8% 90.3%, 93.8% 86.3%, 93.8% 82.4%, 93.8% 78.3%, 93.6% 74.3%, 93.4% 70.3%, 93.1% 66.3%, 92.8% 62.2%, 92.3% 58.2%, 91.8% 54.2%, 91.3% 50.2%, 90.5% 46.2%, 89.8% 42.2%, 88.9% 38.2%, 87.8% 34.2%, 86.7% 30.1%, 85.3% 26.1%, 83.7% 22.1%, 81.5% 18.1%, 78.0% 14.0%, 69.6% 10.1%, 64.1% 6.1%, 62.4% 0.0%",
          "alt": "Lofta cropped puffer in butter, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01-worn-725.webp",
            "srcSet": "/hangline/garments/g01-worn-480.webp 480w, /hangline/garments/g01-worn-725.webp 725w",
            "width": 725,
            "height": 1122,
            "lqip": "data:image/webp;base64,UklGRrwBAABXRUJQVlA4WAoAAAAQAAAADwAAGAAAQUxQSPcAAAARkKNt27FH94dYJcukTe8NpEuXrMG2bdvm2J5pbds2P7538WENETEBcFcU+JTVsPMP7l+OVxU3IJEkMwAJgCSFNTy1LMt61RsNCZDlY/S8HSpJCpJp2A6hMRuqinZh0tW0N6HKOE/LzebTACD8E4WboJkAJFHQ02ImkEXLy2QhUELTzzDQ728H2PRj8RxwhsKLvApc4S/DzfzDh2rgffvYJwrHj4v2y8jQd9z7l67aRX6JwvLTSiEcQkw8X5cgqzk0HSbzAxVARS4Nfv5Eg81QAVWqoc4bN6hzUHKgmxpPX6DOebhMUePmIercgQIo2KDGyV3qPAoFAFZQOCCeAAAAUAQAnQEqEAAZAD8RcLBQLCYkorAIAYAiCWwAnTKEdwHQZM5/uaQtNn044AD+4MR+D9il4HUcsPVlMJnFiEoL11C4crtiqQpxLmXVRmB1ZpKTEkwA7cyeh7j7UaEV4yZy9sisTHRqiRzOW0zkqwFmjecq2agLDlDF9j9veTTqfHWlKtIB2I8Jv2SanPCe8t+qA2cM46e8Wcx4k8USAAA=",
            "alt": "Lofta cropped puffer in butter, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01-back-798.webp",
            "srcSet": "/hangline/garments/g01-back-480.webp 480w, /hangline/garments/g01-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlQBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLEAAAARgJpt27LlfgV3ujOAQ6J6tsoAnt2S2wYkl0SC7K4LuEP87LnL9zJDREwAAGXR/v7YAqvgrCTJUsQqnT71F0VR9D2ZqRSgsUMKKeSu0jCooR+JiEQea2EsZsSXWF+WYJW6ZhgX8sEo5HsUJ4MioI6hK2Qz0Enf5bMPmPnfHLDyv1Vgj+LHB8J94Fje6PyRA+COHX1DIyOjoxO9/TwDNj9S4SzxloGUXFgn8lIBQMGpAAAAVlA4IHwAAADwAwCdASoQABIAPxFysFAsJqSisAgBgCIJZlTARhYhJWwHX3h2OIoAAP7rg3qm38VW1+E1jpqimW9ZHxPwC7PXL73by4MoBn6f1sW2It7lXmSFXTUnC2XF5b2ugRuHN6qVtE5zO5F1pfBJgiSEtI0RWtDwnlhDOCwgAAAA",
            "alt": "Lofta cropped puffer in butter, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01-close-784.webp",
            "srcSet": "/hangline/garments/g01-close-480.webp 480w, /hangline/garments/g01-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAAAQBQCdASoYABgAPxF+tlWsJ6SjKAgBgCIJQBe6Ai+SB76M0agwbHXTLpxclQUL4e/gAP7V9wh7Wt1XoQG5QXlnN/InKE3ZY8F/DgmwydCCgo3h6FAN4nKwBLlNbXz1HQqlYxmnBqHw7gZ7pnkGJadCAOIV700pagomx++EQAA=",
            "alt": "Lofta cropped puffer in butter, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      },
      {
        "name": "Ice",
        "swatch": "#AFCBE4",
        "photo": {
          "src": "/hangline/garments/g01b-front-798.webp",
          "srcSet": "/hangline/garments/g01b-front-480.webp 480w, /hangline/garments/g01b-front-798.webp 798w",
          "width": 798,
          "height": 890,
          "hook": [
            0.5,
            0.0022
          ],
          "size": 0.9889,
          "shadow": {
            "near": "/hangline/garments/g01b-shadow-near.webp",
            "far": "/hangline/garments/g01b-shadow-far.webp",
            "pad": 0.18
          },
          "lqip": "data:image/webp;base64,UklGRlgBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSMYAAAARgFvbtmplP/sGITTg7hqRk1HAJ9fQ3SXS2DN395wCGNRgkXPfu2d/ryEiJgCA4aD3+WUAjoGkWf8ky5DQMEOT7+Jp/TGdbhiAiV1ShEJemiZMlFFpCkX/sxGWjWFRpJBUMg/bxC1dSejxyTCQ/kpNCknhVyZQLCJCidesB5rpxlGELsNAJ12SQpKKXcAclSRVXAZWUtsEjqiZQIvHY+CKnx4T//EMeNRjeRWV1fU1DeWb+go4ZROStnILKAunmVa8bWW0lAJWUDggbAAAAPADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6ZQAE5DN/55vOS9zgAA/tPevmAoNRpnAEnWocMaCmMldd68UYnIr0q83eel7PNChUgliDZlkyLFDSUoaS1pzX+eAh5IVXvwX0WbaNB34AAAAA==",
          "outline": "37.6% 0.0%, 36.1% 6.1%, 30.5% 10.1%, 22.6% 14.1%, 18.9% 18.1%, 16.8% 22.1%, 15.2% 26.2%, 14.0% 30.2%, 12.7% 34.2%, 11.7% 38.2%, 10.8% 42.2%, 10.1% 46.3%, 9.3% 50.3%, 8.7% 54.4%, 8.1% 58.4%, 7.7% 62.4%, 7.3% 66.4%, 6.8% 70.4%, 6.7% 74.5%, 6.3% 78.5%, 6.3% 82.5%, 6.2% 86.5%, 6.2% 90.6%, 6.7% 97.7%, 92.9% 97.7%, 93.4% 90.6%, 93.6% 86.5%, 93.6% 82.5%, 93.4% 78.5%, 93.3% 74.5%, 93.1% 70.4%, 92.7% 66.4%, 92.4% 62.4%, 91.9% 58.4%, 91.4% 54.4%, 91.0% 50.3%, 90.3% 46.3%, 89.4% 42.2%, 88.7% 38.2%, 87.5% 34.2%, 86.4% 30.2%, 85.2% 26.2%, 83.7% 22.1%, 81.7% 18.1%, 77.9% 14.1%, 69.9% 10.1%, 64.4% 6.1%, 62.6% 0.0%",
          "alt": "Lofta cropped puffer in ice, on a hanger"
        },
        "gallery": [
          {
            "kind": "worn",
            "src": "/hangline/garments/g01b-worn-696.webp",
            "srcSet": "/hangline/garments/g01b-worn-480.webp 480w, /hangline/garments/g01b-worn-696.webp 696w",
            "width": 696,
            "height": 1138,
            "lqip": "data:image/webp;base64,UklGRroBAABXRUJQVlA4WAoAAAAQAAAADwAAGQAAQUxQSPAAAAARgGLb2rLlvt+Pa3aHSRDJTIPE+hvuNHf35JLcIbm7OyOwz78bPmEKETEBgADivi2D2YAAIBBdfmdZlvXVlggBIYXs0vUjRkgByKVi2iyZDQiQsGUadDStt2Ag9peWE01mATk06KrTD+RT99IPDHgxuAys0XAzeSqw5+0xGGc0vbyFiytvr2HSP55CcOLtSsK+rrvp+gEwSs+jQGreME2byQV/JgD4qfHnmxo7ASAwoIYqry+pcTYgEAhALRUuLFPlEiRbK2W2DVHltlMPZVbUU+EOhG2EMkuqqfDQ5sMkZVaVU+UZYJujwvIKqnz0QQBWUDggpAAAALAEAJ0BKhAAGgA/EXCwUCwmJKKwCAGAIglAE6ZQjwM6IBZCX3TqoKmnPxF0qoAA9zzDexXo5gkfGGIDFs0fvW9AFXy7pNzj6LCVa6F/3SSa68UFDHxoeDaqb/sm0OsLMO8qZL3nhIPfAOhRM1q53zaTHuQonEGHbicZ2eraR8vTlNO/b/F8kX081qal29O+BZFCAHBqW4mQSUeYg0GM/1+DwAAA",
            "alt": "Lofta cropped puffer in ice, worn"
          },
          {
            "kind": "back",
            "src": "/hangline/garments/g01b-back-798.webp",
            "srcSet": "/hangline/garments/g01b-back-480.webp 480w, /hangline/garments/g01b-back-798.webp 798w",
            "width": 798,
            "height": 890,
            "lqip": "data:image/webp;base64,UklGRlIBAABXRUJQVlA4WAoAAAAQAAAADwAAEQAAQUxQSLoAAAARgFtt2/LkeeNJJTi1V6Gjc5fWpaSO1tgGGQOHLaBzWMDd/fveB/tghYiYAADiR93eXRd8HjjLz0itBwSASGT2hNbqbb4YAnhkhbSkkgdRES9a+GZVVe0Lc/B5Macf+qvRXZ8gdkv7myoTQBeNOt+ZAWb47vrgArDGD5fhjk+2aVyWV8WF53/7SNS+ke9OKtsa+LxB584T+/vMdUMylUpmcrlU240dH+Eh3N5zTlSsT0rQ92tA8pu1+DdWUDggcgAAANADAJ0BKhAAEgA/EXKwUCwmpKKwCAGAIglAE6HEADk6jmn5Zs54AAD+Z4gcbIWuW8MULCuntazX3jQPQWvXGLxiZkzSr92vMUJ66MEzNrMkfNW/vf6/f6HIT+aFJDu90UiO3qGj09qFPdpIKPGKkRagAA==",
            "alt": "Lofta cropped puffer in ice, from the back"
          },
          {
            "kind": "detail",
            "src": "/hangline/garments/g01b-close-784.webp",
            "srcSet": "/hangline/garments/g01b-close-480.webp 480w, /hangline/garments/g01b-close-784.webp 784w",
            "width": 784,
            "height": 784,
            "lqip": "data:image/webp;base64,UklGRqwAAABXRUJQVlA4IKAAAABwBACdASoYABgAPxF2slGsJySiqA1RgCIJZQDA3A/Cq0Ap9zDQtDHqrFMOAAD9/M0nfvcTdoNwP+VpsU74Qk9BsA3l4R1Pd5ltxuR8dnIypIQy6DWiPmhQOh+2AJ/aEVPT0G8o/bTpf03/8YXO//+KTg2bXLCDYw2svYS29EDkSRX7fH/nZIVD7HpKoyjHZd8WbKU9LLJHaJbNNHJ1wAAA",
            "alt": "Lofta cropped puffer in ice, up close"
          }
        ],
        "sizes": [
          {
            "label": "XS",
            "stock": 3
          },
          {
            "label": "S",
            "stock": 6
          },
          {
            "label": "M",
            "stock": 0
          },
          {
            "label": "L",
            "stock": 4
          },
          {
            "label": "XL",
            "stock": 2
          }
        ]
      }
    ],
    "sizeChart": {
      "unit": "cm",
      "rows": [
        {
          "size": "XS",
          "chest": 104,
          "length": 52,
          "sleeve": 60
        },
        {
          "size": "S",
          "chest": 110,
          "length": 54,
          "sleeve": 61
        },
        {
          "size": "M",
          "chest": 116,
          "length": 56,
          "sleeve": 62
        },
        {
          "size": "L",
          "chest": 122,
          "length": 58,
          "sleeve": 63
        },
        {
          "size": "XL",
          "chest": 128,
          "length": 60,
          "sleeve": 64
        }
      ],
      "fitNote": "Boxy and short: take your usual size, or one down for a closer fit."
    },
    "wearWith": [
      "a04",
      "a07"
    ],
    "standIn": "g01"
  }
];
