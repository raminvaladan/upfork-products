"use client"

import * as React from "react"

export function BlankClient() {
  const [clicked, setClicked] = React.useState(false)
  return (
    <button type="button" data-testid="blank" onClick={() => setClicked(true)}>
      {clicked ? "clicked" : "blank"}
    </button>
  )
}
