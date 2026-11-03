"use client"

import { lazyInView } from "@/components/site/lazy-in-view"

/** The two sections whose interactions arrive when they come near: the HTML is the server's, these only add behaviour to it. */
export const ReviewFilter = lazyInView<object>(() => import("./home-enhancers").then((module) => module.ReviewFilterEnhancer))
export const FaqSearch = lazyInView<object>(() => import("./home-enhancers").then((module) => module.FaqEnhancer))
