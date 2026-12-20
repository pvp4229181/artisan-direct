# Artisan Direct

A browser prototype for the ODOP & Cultural Heritage Tech track of Hack Uttar Pradesh 2026. A boutique orders embroidered kurtis directly from a Lucknow workshop. The presenter plays both roles on one device.

![Buyer catalogue with embroidered kurtis](docs/catalogue.jpg)

## Run locally

Use Node.js 22.12+ or 24 and npm.

```sh
npm ci
npm run dev
```

Open the localhost URL that Vite prints. Run `npm test` for the pricing, speech parsing and order tests. Run `npm run build` and `npm run preview` to check the production bundle.

## Two-minute walkthrough

1. In **Buyer**, open **Noor Ivory Kurti** and send the prefilled request for 50 pieces. To publish your own design first, choose **Artisan → My designs → List design**.
2. Switch to **Artisan** on the same request. Tap **बोलें** and say “पचास कुर्तियाँ, भारी कढ़ाई, डिलीवरी सात सौ रुपये”. Check the transcript and choose **Apply transcript**. **Try sample phrase** runs the same parser without the microphone.
3. Check the editable workshop rates. The example uses ₹590 per piece plus ₹500 setup, 20% markup and ₹700 delivery. Send the ₹36,700 quote.
4. As **Buyer**, ask for a revision or accept the quote. Simulate sending payment. As **Artisan**, confirm payment and record two dispatches of 30 and 20 pieces.
5. As **Buyer**, confirm receipt of each shipment. **My orders** retains the record after refresh. Use **Reset demo** in the footer to start over.

## Prototype scope

The demonstration uses fictional accounts, locally generated records and illustrative AI-generated product photography. Data stays in localStorage on this browser and origin, with updates across tabs. Role switching only changes the interface. Anyone using the same browser can inspect all records, including costing details. Use fictional data only. The payment controls, carrier references and delivery events simulate an order. There is no payment processing, courier connection or account service.

The [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) uses hi-IN where supported. Use localhost or HTTPS and allow microphone access. The browser may send audio to its recognition provider. The parser supports common Hindi number words, digits and embroidery terms. Always review the fields. Typed entry works independently.

## Tools and credits

Built with [React](https://react.dev), [Vite](https://vite.dev), [Lucide](https://lucide.dev) and [Fontsource](https://fontsource.org) packages for DM Sans and EB Garamond. Imagery generated with OpenAI ImageGen. Developed with OpenAI Codex.

