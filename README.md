# Makan Split

Live: https://ac-makan-split.pages.dev

Splits a restaurant bill by dish, the Singapore way:

- tap who shared each dish; unassigned dishes are split between everyone
- 10% service charge on the food, then 9% GST on food + service (each can be switched off)
- shares are rounded with the largest-remainder method, so they always add up to the bill to the cent
- "paid by" shows who owes whom, and one button copies a summary for the group chat
- the bill is saved in the browser (localStorage)

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Magic UI and React Bits components.

## Run it

```bash
npm install
npm run dev
```
