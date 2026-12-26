# Pharmacy Distribution

A website for a medicine warehouse. Staff log in, see the stock on every rack in 3D, send medicine to pharmacies and add new stock.

![Pharmacy Distribution on a laptop and a phone](docs/cover.jpg)

**Built with:** React, Three.js, Node.js, Express and SQLite. The code was written with AI assistance (Claude).

## Demo

![Demo of Pharmacy Distribution](docs/demo.gif)

## Logo and colours

![Logo, font and colours](docs/brand.jpg)

The logo file is `client/public/logo.svg`.

## Run it

You need Node.js 22 or newer. Open this folder in VS Code and run these in the terminal:

    npm ci
    npm run dev

Then open http://localhost:3000. The API page is at http://localhost:3000/api-docs.

## The main idea

**The 3D warehouse shows the database.** Each rack is one medicine and each box is 10 packs. Send 20 packs and two boxes disappear. A red sign means low stock.

## Folders

| Folder | What is inside |
|---|---|
| `client/` | The website the user sees (frontend) |
| `server/` | The API, login and database code (backend) |
| `tests/` | Unit, integration and browser tests |
| `postman/` | API requests with checks |
| `.github/workflows/` | Tells GitHub to run the tests on every push |

## Files in client/src

| File | Job |
|---|---|
| `main.jsx` | Starts React |
| `App.jsx` | Keeps the data and decides what to show |
| `LoginForm.jsx` | Login and create account |
| `Overview.jsx` | The stock list and the orders list |
| `MedicinePanel.jsx` | One medicine: send it or add stock |
| `Warehouse.jsx` | Connects React to the 3D scene |
| `scene.js` | Draws the racks, boxes and van |
| `stock.js` | Works out low stock and the number of boxes |
| `api.js` | Sends requests to the server |
| `style.css` | Colours and layout |

## Files in server

| File | Job |
|---|---|
| `index.js` | Starts the server |
| `app.js` | All API addresses (routes) |
| `auth.js` | Protects passwords, and makes and checks login tokens |
| `validation.js` | Checks the data users send |
| `db.js` | Creates the tables and sample data |
| `openapi.js` | Describes the API for Swagger |

## Database tables

`users`, `medicines`, `pharmacies` and `orders`. Each order points to one medicine and one pharmacy.

## What happens when you send an order

1. `MedicinePanel.jsx` reads the pharmacy and the number of packs.
2. `App.jsx` passes them to `api.js`, which sends `POST /api/orders` with the login token.
3. `auth.js` checks the token.
4. `app.js` checks the quantity and that there is enough stock.
5. The database takes away the stock and saves the order. This is a transaction: both happen, or neither.
6. `App.jsx` loads the new stock, `scene.js` removes the boxes, and the van drives away.

## Questions to practise

1. How does the 3D warehouse know how many boxes to show?
2. What happens if someone orders more than the stock?
3. Why is a transaction used for an order?
4. Why does the server check the quantity when the page already has `min="1"`?
5. Why is the password stored as a hash?

## Limits

Anyone can create an account, there is one role for all users, and the medicines are sample data.

## Tests

    npx playwright install chromium
    npm run test:coverage
    npm run test:api
    npm run test:e2e
