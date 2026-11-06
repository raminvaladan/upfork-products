// Written by scripts/photos/export.py from scripts/photos/catalogue.json and the pictures found in the
// source folder. Do not edit by hand: change the catalogue or the pictures and run the pipeline again.
// A piece with standIn shows another slot's pictures and data until its own pictures exist.
import type { Accessory } from "@/registry/hangline/types";

export const accessories: (Accessory & { standIn?: string })[] = [
  {
    "id": "a01",
    "slug": "pellow-bucket-hat",
    "href": "/pieces/pellow-bucket-hat",
    "name": "Pellow bucket hat",
    "price": 35,
    "currency": "EUR",
    "description": "Soft wide-wale corduroy with a stitched brim.",
    "photo": {
      "src": "/hangline/accessories/a01-top-960.webp",
      "srcSet": "/hangline/accessories/a01-top-480.webp 480w, /hangline/accessories/a01-top-960.webp 960w, /hangline/accessories/a01-top-1600.webp 1600w",
      "width": 1600,
      "height": 1600,
      "shadow": "/hangline/accessories/a01-shadow.webp",
      "lqip": "data:image/webp;base64,UklGRh4BAABXRUJQVlA4WAoAAAAQAAAADwAADwAAQUxQSKcAAAARgFvbtmplvXsYRK6pu3sBhMSkGrl0QEoLZBY7pNRgkWbu7tx37/n+W4iICQAMmLLaHBDiDXlzh+8/5yvtCGBoP9OE4SyCCUrv9d95763XAUTY0X9N6NxzfkCjd5rU6giMqk3BL8JyKqHuwrqGaax4m8z6BRjQMFmofQRZNz5MZHUvwwj96qz33v3rdyuCMOE04XUvBhB6Vm9/P4/mSxDiBYrqKzNBAABWUDggUAAAANABAJ0BKhAAEAAEAGgliO4IKEMAAcmAAP7s/f+zwyanMEJ9kSK682PKBrzo4tKQOsn7sU65ClQQIWLN8nmDxN6Sr5+ZIGG1STlP+3A4SgAA",
      "alt": "Pellow bucket hat, from above"
    },
    "place": {
      "x": 0.2,
      "y": 0.3,
      "rotation": -8
    },
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a01-top-960.webp",
        "srcSet": "/hangline/accessories/a01-top-480.webp 480w, /hangline/accessories/a01-top-960.webp 960w, /hangline/accessories/a01-top-1600.webp 1600w",
        "width": 1600,
        "height": 1600,
        "lqip": "data:image/webp;base64,UklGRh4BAABXRUJQVlA4WAoAAAAQAAAADwAADwAAQUxQSKcAAAARgFvbtmplvXsYRK6pu3sBhMSkGrl0QEoLZBY7pNRgkWbu7tx37/n+W4iICQAMmLLaHBDiDXlzh+8/5yvtCGBoP9OE4SyCCUrv9d95763XAUTY0X9N6NxzfkCjd5rU6giMqk3BL8JyKqHuwrqGaax4m8z6BRjQMFmofQRZNz5MZHUvwwj96qz33v3rdyuCMOE04XUvBhB6Vm9/P4/mSxDiBYrqKzNBAABWUDggUAAAANABAJ0BKhAAEAAEAGgliO4IKEMAAcmAAP7s/f+zwyanMEJ9kSK682PKBrzo4tKQOsn7sU65ClQQIWLN8nmDxN6Sr5+ZIGG1STlP+3A4SgAA",
        "alt": "Pellow bucket hat, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a01-close-960.webp",
        "srcSet": "/hangline/accessories/a01-close-480.webp 480w, /hangline/accessories/a01-close-960.webp 960w, /hangline/accessories/a01-close-1600.webp 1600w",
        "width": 1600,
        "height": 1600,
        "lqip": "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAACQBACdASoYABgAPwlurVArpqQit/VYAXAhCWUAuDAQ776CdlYTnehzR7rVjgAA/tMcR/4M1y9fydKbZO2xc6iMjfe/PdyjcU9Duj9JP0xPJWl4CrZy+qhwAAA=",
        "alt": "Pellow bucket hat, up close"
      }
    ],
    "variants": {
      "label": "Size",
      "options": [
        {
          "label": "S/M",
          "stock": 6
        },
        {
          "label": "M/L",
          "stock": 4
        }
      ]
    }
  },
  {
    "id": "a02",
    "slug": "linko-chunky-chain",
    "href": "/pieces/linko-chunky-chain",
    "name": "Linko chunky chain",
    "price": 45,
    "currency": "EUR",
    "description": "Heavy curb links in polished steel, with a plain clasp.",
    "photo": {
      "src": "/hangline/accessories/a02-top-784.webp",
      "srcSet": "/hangline/accessories/a02-top-480.webp 480w, /hangline/accessories/a02-top-784.webp 784w",
      "width": 784,
      "height": 784,
      "shadow": "/hangline/accessories/a02-shadow.webp",
      "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAADwAAQUxQSLQAAAARgJtt27Hnet73/avY3MCubLPLANYCap3KTtr/SJu/SmXbXMLm9w0RERMAoMDNExT2itS9hbXldJSNlsivgaCwsZ9k0RbF1jTA1CUKUEQ8BWitlc9HChoMbSto0LgGMRZnlxgw0rqCBs1qDQY0VRcIKPar0Za8OxA0y81iLJVHCBjmnBgw0u3CgKb42VMcxnDVaEHJ7TxA572HiE3c+2JB5txPGRqrInrp6fUsH429gsBwUABWUDggcgAAAFACAJ0BKhAAEAAEAGgllAA5wW4IskdPpL1O4ADuWMr/m+C1m/AhrhFZ/swRQNI7pA8lRmnjWz0wRhn+5HfkarbPoUYoZGzhfiaEfoP/yP9FsP3fuTtN+77Dnaj16IEPKBkALbQ+d+zfIo357Dg8PRA4AA==",
      "alt": "Linko chunky chain, from above"
    },
    "place": {
      "x": 0.5,
      "y": 0.28,
      "rotation": 4
    },
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a02-top-784.webp",
        "srcSet": "/hangline/accessories/a02-top-480.webp 480w, /hangline/accessories/a02-top-784.webp 784w",
        "width": 784,
        "height": 784,
        "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAADwAAQUxQSLQAAAARgJtt27Hnet73/avY3MCubLPLANYCap3KTtr/SJu/SmXbXMLm9w0RERMAoMDNExT2itS9hbXldJSNlsivgaCwsZ9k0RbF1jTA1CUKUEQ8BWitlc9HChoMbSto0LgGMRZnlxgw0rqCBs1qDQY0VRcIKPar0Za8OxA0y81iLJVHCBjmnBgw0u3CgKb42VMcxnDVaEHJ7TxA572HiE3c+2JB5txPGRqrInrp6fUsH429gsBwUABWUDggcgAAAFACAJ0BKhAAEAAEAGgllAA5wW4IskdPpL1O4ADuWMr/m+C1m/AhrhFZ/swRQNI7pA8lRmnjWz0wRhn+5HfkarbPoUYoZGzhfiaEfoP/yP9FsP3fuTtN+77Dnaj16IEPKBkALbQ+d+zfIo357Dg8PRA4AA==",
        "alt": "Linko chunky chain, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a02-close-960.webp",
        "srcSet": "/hangline/accessories/a02-close-480.webp 480w, /hangline/accessories/a02-close-960.webp 960w, /hangline/accessories/a02-close-1024.webp 1024w",
        "width": 1024,
        "height": 1024,
        "lqip": "data:image/webp;base64,UklGRo4AAABXRUJQVlA4IIIAAABQBACdASoYABgAPxF+tlWsJ6SjKAgBgCIJZwAD5Jg/K+lPT2Swxkv2XznAAD/RYrsGif/frhtN3lXECNIaGF683mfoNJikVROd9nMHXldpbaeiMu52k8IVV7fr74+9A5ujFyJvPW01udjolGe/KuOTnN+qKuw0WwXnva7zvSCAAAAA",
        "alt": "Linko chunky chain, up close"
      }
    ],
    "variants": {
      "label": "Length",
      "options": [
        {
          "label": "45 cm",
          "stock": 5
        },
        {
          "label": "50 cm",
          "stock": 3
        }
      ]
    }
  },
  {
    "id": "a03",
    "slug": "juxa-sling-bag",
    "href": "/pieces/juxa-sling-bag",
    "name": "Juxa sling bag",
    "price": 49,
    "currency": "EUR",
    "description": "A small nylon crossbody with one zip pocket and an adjustable strap.",
    "photo": {
      "src": "/hangline/accessories/a03-top-732.webp",
      "srcSet": "/hangline/accessories/a03-top-480.webp 480w, /hangline/accessories/a03-top-732.webp 732w",
      "width": 732,
      "height": 732,
      "shadow": "/hangline/accessories/a03-shadow.webp",
      "lqip": "data:image/webp;base64,UklGRpgBAABXRUJQVlA4WAoAAAAQAAAAEwAAEwAAQUxQSAgBAAARkGttmyFbX1X17Ni2zdC2QntH5jXYCvdxpNS2kfqEdqTGF3T1uYaImABoBeCDW8BbYeL5i6dn94bCITwUCqn/nCukRsn8t5Zp25b5m9swXAJ4TJtuy7mqpEv6lmhR77BEKECJJtLxMHkSLpzlZcvD4fsACIU058QITR1NdsAwsMug7f8g92HA9+sI7tLSOHx1/50QyGGyfOvYGpMLLYwAih5BvOQ/jcX6RKcUCDgK1U/SMs1/1l//GKcJCjtdQPcrm+4DFDEdUsa+24kAohvnt/aGgDNPICEQfe3XxdFsPwC+ttvfk4UEJFB1+iv55+tn8n4GJAAICci09tn1+09qAQm9MuApJABWUDggagAAAJADAJ0BKhQAFAA/EX63VawnpSMoCAGAIglpYkkAGz9FLoiPsAAA/u2T/aB1jDoJ8ri6cdbwiY2JRPGfzhXZbmWPATgZ+1hfc/h+sHBt8TKjFb5q0kWEvVPtTcL4xrjq9UsQOovVc4UAAAA=",
      "alt": "Juxa sling bag, from above"
    },
    "place": {
      "x": 0.8,
      "y": 0.32,
      "rotation": 6
    },
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a03-top-732.webp",
        "srcSet": "/hangline/accessories/a03-top-480.webp 480w, /hangline/accessories/a03-top-732.webp 732w",
        "width": 732,
        "height": 732,
        "lqip": "data:image/webp;base64,UklGRpgBAABXRUJQVlA4WAoAAAAQAAAAEwAAEwAAQUxQSAgBAAARkGttmyFbX1X17Ni2zdC2QntH5jXYCvdxpNS2kfqEdqTGF3T1uYaImABoBeCDW8BbYeL5i6dn94bCITwUCqn/nCukRsn8t5Zp25b5m9swXAJ4TJtuy7mqpEv6lmhR77BEKECJJtLxMHkSLpzlZcvD4fsACIU058QITR1NdsAwsMug7f8g92HA9+sI7tLSOHx1/50QyGGyfOvYGpMLLYwAih5BvOQ/jcX6RKcUCDgK1U/SMs1/1l//GKcJCjtdQPcrm+4DFDEdUsa+24kAohvnt/aGgDNPICEQfe3XxdFsPwC+ttvfk4UEJFB1+iv55+tn8n4GJAAICci09tn1+09qAQm9MuApJABWUDggagAAAJADAJ0BKhQAFAA/EX63VawnpSMoCAGAIglpYkkAGz9FLoiPsAAA/u2T/aB1jDoJ8ri6cdbwiY2JRPGfzhXZbmWPATgZ+1hfc/h+sHBt8TKjFb5q0kWEvVPtTcL4xrjq9UsQOovVc4UAAAA=",
        "alt": "Juxa sling bag, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a03-close-960.webp",
        "srcSet": "/hangline/accessories/a03-close-480.webp 480w, /hangline/accessories/a03-close-960.webp 960w, /hangline/accessories/a03-close-1024.webp 1024w",
        "width": 1024,
        "height": 1024,
        "lqip": "data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAADwAwCdASoYABgAPxF6tFOsJySiqAqpgCIJaQAAJasFUfcHhwoJ9dugAPcl0KEKR2ZxsX6k5er85QAhaW4tB5Rakbpo8lniHn/19wAA",
        "alt": "Juxa sling bag, up close"
      }
    ]
  },
  {
    "id": "a04",
    "slug": "brimo-washed-cap",
    "href": "/pieces/brimo-washed-cap",
    "name": "Brimo washed cap",
    "price": 29,
    "currency": "EUR",
    "description": "Washed cotton twill with a curved brim and a plain back strap.",
    "photo": {
      "src": "/hangline/accessories/a04-top-768.webp",
      "srcSet": "/hangline/accessories/a04-top-480.webp 480w, /hangline/accessories/a04-top-768.webp 768w",
      "width": 768,
      "height": 768,
      "shadow": "/hangline/accessories/a04-shadow.webp",
      "lqip": "data:image/webp;base64,UklGRpYBAABXRUJQVlA4WAoAAAAQAAAAFwAAFwAAQUxQSPEAAAARkGttu2k735xzHdu270GVVdo+lX16szI6Bl3SZaTPVbCyynMm/mDOeQ0RMQGwCzgF/Dmi2tavb3fbU8C8BDrfkvXbGgRzCYwTKSmlVEQbEA7OSh61Iqt+pEoIW4AzkuSU5oWDIeyj0S5Dv5PA/uOo0OSrqQbiP4FG0j6ShhD8F2CApN+iq4eU34xNoJa035KNo/iBjIeiThs4XpNyGfqZDGYJcEXSpegNGBxnfq/AXXt+LyFcS8ZDmjMENoFGUh406WIs9pNRNq0e8sBtEOghklIqKYkWIODmmPpF1h/L4PDlyBo+unt+2JsGBn8Bp4AdAFZQOCB+AAAA0AMAnQEqGAAYAD8RerVTrCekoqgKqYAiCWNkokL6RFxCr9dXdsbAAP7rTRWT5lvnmu4gsQGJ4kD1XoJ4bsww6Vziir7dOfxaCot4U8a9JEJikUUbP3MprrFNmoTAFilF67Pw8uuMqwOKfwWQB6G1lRNW5yipVeeG3T6QAAAA",
      "alt": "Brimo washed cap, from above"
    },
    "place": {
      "x": 0.22,
      "y": 0.74,
      "rotation": 10
    },
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a04-top-768.webp",
        "srcSet": "/hangline/accessories/a04-top-480.webp 480w, /hangline/accessories/a04-top-768.webp 768w",
        "width": 768,
        "height": 768,
        "lqip": "data:image/webp;base64,UklGRpYBAABXRUJQVlA4WAoAAAAQAAAAFwAAFwAAQUxQSPEAAAARkGttu2k735xzHdu270GVVdo+lX16szI6Bl3SZaTPVbCyynMm/mDOeQ0RMQGwCzgF/Dmi2tavb3fbU8C8BDrfkvXbGgRzCYwTKSmlVEQbEA7OSh61Iqt+pEoIW4AzkuSU5oWDIeyj0S5Dv5PA/uOo0OSrqQbiP4FG0j6ShhD8F2CApN+iq4eU34xNoJa035KNo/iBjIeiThs4XpNyGfqZDGYJcEXSpegNGBxnfq/AXXt+LyFcS8ZDmjMENoFGUh406WIs9pNRNq0e8sBtEOghklIqKYkWIODmmPpF1h/L4PDlyBo+unt+2JsGBn8Bp4AdAFZQOCB+AAAA0AMAnQEqGAAYAD8RerVTrCekoqgKqYAiCWNkokL6RFxCr9dXdsbAAP7rTRWT5lvnmu4gsQGJ4kD1XoJ4bsww6Vziir7dOfxaCot4U8a9JEJikUUbP3MprrFNmoTAFilF67Pw8uuMqwOKfwWQB6G1lRNW5yipVeeG3T6QAAAA",
        "alt": "Brimo washed cap, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a04-close-960.webp",
        "srcSet": "/hangline/accessories/a04-close-480.webp 480w, /hangline/accessories/a04-close-960.webp 960w, /hangline/accessories/a04-close-1024.webp 1024w",
        "width": 1024,
        "height": 1024,
        "lqip": "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAABQBACdASoYABgAPv1qqlArJiQit/qoAWAfiWcAwzQtx18EdXMmvmY1QExAAP7r94Eymc/ijJn16hcVe97HCx9BiYtcp8O9TlelENjnw0UXmVcH75rgAA==",
        "alt": "Brimo washed cap, up close"
      }
    ]
  },
  {
    "id": "a05",
    "slug": "juxa-sling-bag-2",
    "href": "/pieces/juxa-sling-bag-2",
    "name": "Juxa sling bag",
    "price": 49,
    "currency": "EUR",
    "description": "A small nylon crossbody with one zip pocket and an adjustable strap.",
    "photo": {
      "src": "/hangline/accessories/a03-top-732.webp",
      "srcSet": "/hangline/accessories/a03-top-480.webp 480w, /hangline/accessories/a03-top-732.webp 732w",
      "width": 732,
      "height": 732,
      "shadow": "/hangline/accessories/a03-shadow.webp",
      "lqip": "data:image/webp;base64,UklGRpgBAABXRUJQVlA4WAoAAAAQAAAAEwAAEwAAQUxQSAgBAAARkGttmyFbX1X17Ni2zdC2QntH5jXYCvdxpNS2kfqEdqTGF3T1uYaImABoBeCDW8BbYeL5i6dn94bCITwUCqn/nCukRsn8t5Zp25b5m9swXAJ4TJtuy7mqpEv6lmhR77BEKECJJtLxMHkSLpzlZcvD4fsACIU058QITR1NdsAwsMug7f8g92HA9+sI7tLSOHx1/50QyGGyfOvYGpMLLYwAih5BvOQ/jcX6RKcUCDgK1U/SMs1/1l//GKcJCjtdQPcrm+4DFDEdUsa+24kAohvnt/aGgDNPICEQfe3XxdFsPwC+ttvfk4UEJFB1+iv55+tn8n4GJAAICci09tn1+09qAQm9MuApJABWUDggagAAAJADAJ0BKhQAFAA/EX63VawnpSMoCAGAIglpYkkAGz9FLoiPsAAA/u2T/aB1jDoJ8ri6cdbwiY2JRPGfzhXZbmWPATgZ+1hfc/h+sHBt8TKjFb5q0kWEvVPtTcL4xrjq9UsQOovVc4UAAAA=",
      "alt": "Juxa sling bag, from above"
    },
    "place": {
      "x": 0.5,
      "y": 0.72,
      "rotation": -4
    },
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a03-top-732.webp",
        "srcSet": "/hangline/accessories/a03-top-480.webp 480w, /hangline/accessories/a03-top-732.webp 732w",
        "width": 732,
        "height": 732,
        "lqip": "data:image/webp;base64,UklGRpgBAABXRUJQVlA4WAoAAAAQAAAAEwAAEwAAQUxQSAgBAAARkGttmyFbX1X17Ni2zdC2QntH5jXYCvdxpNS2kfqEdqTGF3T1uYaImABoBeCDW8BbYeL5i6dn94bCITwUCqn/nCukRsn8t5Zp25b5m9swXAJ4TJtuy7mqpEv6lmhR77BEKECJJtLxMHkSLpzlZcvD4fsACIU058QITR1NdsAwsMug7f8g92HA9+sI7tLSOHx1/50QyGGyfOvYGpMLLYwAih5BvOQ/jcX6RKcUCDgK1U/SMs1/1l//GKcJCjtdQPcrm+4DFDEdUsa+24kAohvnt/aGgDNPICEQfe3XxdFsPwC+ttvfk4UEJFB1+iv55+tn8n4GJAAICci09tn1+09qAQm9MuApJABWUDggagAAAJADAJ0BKhQAFAA/EX63VawnpSMoCAGAIglpYkkAGz9FLoiPsAAA/u2T/aB1jDoJ8ri6cdbwiY2JRPGfzhXZbmWPATgZ+1hfc/h+sHBt8TKjFb5q0kWEvVPtTcL4xrjq9UsQOovVc4UAAAA=",
        "alt": "Juxa sling bag, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a03-close-960.webp",
        "srcSet": "/hangline/accessories/a03-close-480.webp 480w, /hangline/accessories/a03-close-960.webp 960w, /hangline/accessories/a03-close-1024.webp 1024w",
        "width": 1024,
        "height": 1024,
        "lqip": "data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAADwAwCdASoYABgAPxF6tFOsJySiqAqpgCIJaQAAJasFUfcHhwoJ9dugAPcl0KEKR2ZxsX6k5er85QAhaW4tB5Rakbpo8lniHn/19wAA",
        "alt": "Juxa sling bag, up close"
      }
    ],
    "standIn": "a03"
  },
  {
    "id": "a06",
    "slug": "pellow-bucket-hat-2",
    "href": "/pieces/pellow-bucket-hat-2",
    "name": "Pellow bucket hat",
    "price": 35,
    "currency": "EUR",
    "description": "Soft wide-wale corduroy with a stitched brim.",
    "photo": {
      "src": "/hangline/accessories/a01-top-960.webp",
      "srcSet": "/hangline/accessories/a01-top-480.webp 480w, /hangline/accessories/a01-top-960.webp 960w, /hangline/accessories/a01-top-1600.webp 1600w",
      "width": 1600,
      "height": 1600,
      "shadow": "/hangline/accessories/a01-shadow.webp",
      "lqip": "data:image/webp;base64,UklGRh4BAABXRUJQVlA4WAoAAAAQAAAADwAADwAAQUxQSKcAAAARgFvbtmplvXsYRK6pu3sBhMSkGrl0QEoLZBY7pNRgkWbu7tx37/n+W4iICQAMmLLaHBDiDXlzh+8/5yvtCGBoP9OE4SyCCUrv9d95763XAUTY0X9N6NxzfkCjd5rU6giMqk3BL8JyKqHuwrqGaax4m8z6BRjQMFmofQRZNz5MZHUvwwj96qz33v3rdyuCMOE04XUvBhB6Vm9/P4/mSxDiBYrqKzNBAABWUDggUAAAANABAJ0BKhAAEAAEAGgliO4IKEMAAcmAAP7s/f+zwyanMEJ9kSK682PKBrzo4tKQOsn7sU65ClQQIWLN8nmDxN6Sr5+ZIGG1STlP+3A4SgAA",
      "alt": "Pellow bucket hat, from above"
    },
    "place": {
      "x": 0.78,
      "y": 0.76,
      "rotation": 12
    },
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a01-top-960.webp",
        "srcSet": "/hangline/accessories/a01-top-480.webp 480w, /hangline/accessories/a01-top-960.webp 960w, /hangline/accessories/a01-top-1600.webp 1600w",
        "width": 1600,
        "height": 1600,
        "lqip": "data:image/webp;base64,UklGRh4BAABXRUJQVlA4WAoAAAAQAAAADwAADwAAQUxQSKcAAAARgFvbtmplvXsYRK6pu3sBhMSkGrl0QEoLZBY7pNRgkWbu7tx37/n+W4iICQAMmLLaHBDiDXlzh+8/5yvtCGBoP9OE4SyCCUrv9d95763XAUTY0X9N6NxzfkCjd5rU6giMqk3BL8JyKqHuwrqGaax4m8z6BRjQMFmofQRZNz5MZHUvwwj96qz33v3rdyuCMOE04XUvBhB6Vm9/P4/mSxDiBYrqKzNBAABWUDggUAAAANABAJ0BKhAAEAAEAGgliO4IKEMAAcmAAP7s/f+zwyanMEJ9kSK682PKBrzo4tKQOsn7sU65ClQQIWLN8nmDxN6Sr5+ZIGG1STlP+3A4SgAA",
        "alt": "Pellow bucket hat, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a01-close-960.webp",
        "srcSet": "/hangline/accessories/a01-close-480.webp 480w, /hangline/accessories/a01-close-960.webp 960w, /hangline/accessories/a01-close-1600.webp 1600w",
        "width": 1600,
        "height": 1600,
        "lqip": "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAACQBACdASoYABgAPwlurVArpqQit/VYAXAhCWUAuDAQ776CdlYTnehzR7rVjgAA/tMcR/4M1y9fydKbZO2xc6iMjfe/PdyjcU9Duj9JP0xPJWl4CrZy+qhwAAA=",
        "alt": "Pellow bucket hat, up close"
      }
    ],
    "variants": {
      "label": "Size",
      "options": [
        {
          "label": "S/M",
          "stock": 6
        },
        {
          "label": "M/L",
          "stock": 4
        }
      ]
    },
    "standIn": "a01"
  },
  {
    "id": "a07",
    "slug": "linko-chunky-chain-2",
    "href": "/pieces/linko-chunky-chain-2",
    "name": "Linko chunky chain",
    "price": 45,
    "currency": "EUR",
    "description": "Heavy curb links in polished steel, with a plain clasp.",
    "photo": {
      "src": "/hangline/accessories/a02-top-784.webp",
      "srcSet": "/hangline/accessories/a02-top-480.webp 480w, /hangline/accessories/a02-top-784.webp 784w",
      "width": 784,
      "height": 784,
      "shadow": "/hangline/accessories/a02-shadow.webp",
      "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAADwAAQUxQSLQAAAARgJtt27Hnet73/avY3MCubLPLANYCap3KTtr/SJu/SmXbXMLm9w0RERMAoMDNExT2itS9hbXldJSNlsivgaCwsZ9k0RbF1jTA1CUKUEQ8BWitlc9HChoMbSto0LgGMRZnlxgw0rqCBs1qDQY0VRcIKPar0Za8OxA0y81iLJVHCBjmnBgw0u3CgKb42VMcxnDVaEHJ7TxA572HiE3c+2JB5txPGRqrInrp6fUsH429gsBwUABWUDggcgAAAFACAJ0BKhAAEAAEAGgllAA5wW4IskdPpL1O4ADuWMr/m+C1m/AhrhFZ/swRQNI7pA8lRmnjWz0wRhn+5HfkarbPoUYoZGzhfiaEfoP/yP9FsP3fuTtN+77Dnaj16IEPKBkALbQ+d+zfIo357Dg8PRA4AA==",
      "alt": "Linko chunky chain, from above"
    },
    "place": {
      "x": 0.36,
      "y": 0.52,
      "rotation": 0
    },
    "gallery": [
      {
        "kind": "detail",
        "src": "/hangline/accessories/a02-top-784.webp",
        "srcSet": "/hangline/accessories/a02-top-480.webp 480w, /hangline/accessories/a02-top-784.webp 784w",
        "width": 784,
        "height": 784,
        "lqip": "data:image/webp;base64,UklGRkwBAABXRUJQVlA4WAoAAAAQAAAADwAADwAAQUxQSLQAAAARgJtt27Hnet73/avY3MCubLPLANYCap3KTtr/SJu/SmXbXMLm9w0RERMAoMDNExT2itS9hbXldJSNlsivgaCwsZ9k0RbF1jTA1CUKUEQ8BWitlc9HChoMbSto0LgGMRZnlxgw0rqCBs1qDQY0VRcIKPar0Za8OxA0y81iLJVHCBjmnBgw0u3CgKb42VMcxnDVaEHJ7TxA572HiE3c+2JB5txPGRqrInrp6fUsH429gsBwUABWUDggcgAAAFACAJ0BKhAAEAAEAGgllAA5wW4IskdPpL1O4ADuWMr/m+C1m/AhrhFZ/swRQNI7pA8lRmnjWz0wRhn+5HfkarbPoUYoZGzhfiaEfoP/yP9FsP3fuTtN+77Dnaj16IEPKBkALbQ+d+zfIo357Dg8PRA4AA==",
        "alt": "Linko chunky chain, from above"
      },
      {
        "kind": "detail",
        "src": "/hangline/accessories/a02-close-960.webp",
        "srcSet": "/hangline/accessories/a02-close-480.webp 480w, /hangline/accessories/a02-close-960.webp 960w, /hangline/accessories/a02-close-1024.webp 1024w",
        "width": 1024,
        "height": 1024,
        "lqip": "data:image/webp;base64,UklGRo4AAABXRUJQVlA4IIIAAABQBACdASoYABgAPxF+tlWsJ6SjKAgBgCIJZwAD5Jg/K+lPT2Swxkv2XznAAD/RYrsGif/frhtN3lXECNIaGF683mfoNJikVROd9nMHXldpbaeiMu52k8IVV7fr74+9A5ujFyJvPW01udjolGe/KuOTnN+qKuw0WwXnva7zvSCAAAAA",
        "alt": "Linko chunky chain, up close"
      }
    ],
    "variants": {
      "label": "Length",
      "options": [
        {
          "label": "45 cm",
          "stock": 5
        },
        {
          "label": "50 cm",
          "stock": 3
        }
      ]
    },
    "standIn": "a02"
  }
];
