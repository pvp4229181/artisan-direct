# Artisan Direct

A browser prototype for the ODOP & Cultural Heritage Tech track of Hack Uttar Pradesh 2026. Artisans upload a product photo and speak a Hindi description and price. Bulk buyers can request a quote and order directly from the workshop. Judges can play both roles on one device.

[Try a voice listing](https://artisan-direct.vercel.app/#sandbox-artisan/new) · [Start the guided demo](https://artisan-direct.vercel.app/#demo) · [Bulk buyer](https://artisan-direct.vercel.app/#buyer) · [Artisan](https://artisan-direct.vercel.app/#artisan)

![Artisan Direct workspace chooser](docs/catalogue.jpg)

## Run locally

Use Node.js 22.12+ or 24 and npm.

```sh
npm ci
npm run dev
```

Open the localhost URL that Vite prints for the guided demo and guest workspaces. For account features, use the hosted site or run `vercel dev` with a private Vercel Blob store connected to your own project. The server needs `BLOB_READ_WRITE_TOKEN`. Keep this secret out of client code and Git. Run `npm test` for the pricing, speech parsing and order tests. Run `npm run build` and `npm run preview` to check the production bundle.

## हिन्दी में बोलकर डिज़ाइन जोड़ें

[हिन्दी डेमो खोलें](https://artisan-direct.vercel.app/#sandbox-artisan/new/hi) और फ़ोटो चुनें। **बोलें** दबाकर उत्पाद की जानकारी और दाम बताएँ। **सुनें** से निर्देश फिर सुनें। **डिज़ाइन प्रकाशित करें** दबाकर खरीदार की सूची में डिज़ाइन डालें।

Choose **हिन्दी** on the home page or in the artisan workspace. The browser remembers the choice. The artisan can replay Hindi guidance or turn automatic speech off. The buyer workspace stays in English. Hindi dictation needs microphone permission. A Hindi system voice can read the actual product description back. On devices without one, the site uses bundled spoken instructions and reads the price using recorded Hindi number words. Tap **सुनें** to start or repeat audio and **आवाज़ बंद करें** to mute automatic guidance.

The published listing keeps the original description and a buyer-facing English version. A local glossary handles common fabrics, colours and craft names. For unfamiliar Hindi text the app tries the [browser’s Translator API](https://developer.chrome.com/docs/ai/translator-api). A first use may need a language pack. Unknown words can remain in Hindi if the browser cannot translate them. Prices and quantities stay numeric. Names, addresses and buyer notes are preserved as entered.

## List a design without typing

1. Choose **Artisan → Sign up**. Enter a workshop name, username and password. For a quick trial, use the [guest listing form](https://artisan-direct.vercel.app/#sandbox-artisan/new).
2. Choose **List design** and upload a photo or pick a sample. In Chrome, tap **बोलें** and allow microphone access. Say “सफेद सूती कुर्ती पर फूलों की चिकनकारी, कीमत आठ सौ पचास रुपये।” You can also describe the product and give the price in separate recordings.
3. Check the description and ₹850 per piece. The form generates a title from the description, recognises common fabrics and defaults to a 10-piece minimum. Tap **Publish design**.
4. Open the workspace menu and switch to **Bulk buyer**. Sign up separately for that role. Open the new listing to request 50 pieces. The artisan’s quote starts at ₹42,500 before delivery.

## Three-step demo

1. Open the [guided demo](https://artisan-direct.vercel.app/#demo). As the buyer, send the English request for 50 Noor Ivory kurtis. The page switches to the artisan.
2. Choose **Hear request in Hindi**. Tap **Speak reply** to dictate a Hindi answer or **Use sample reply** to try it without a microphone. Choose **Send reply & quote**. The sample quote is fixed at ₹36,700 including ₹700 for delivery.
3. Read the English reply as the buyer. Open **Original Hindi reply** to compare. Optionally accept the quote and simulate delivery of two parcels, 30 and 20 pieces. No payment is collected. Restart or refresh to reset.

## Messages in the workspaces

The buyer can add an English note to a request. The artisan can hear the quantity, colour, embroidery, sizes, PIN, date and translated note. Both participants can continue the conversation under **Messages**. Spoken replies are drafts until the artisan sends them. Messages do not change the price or order status. The quote form still handles pricing. Each conversation holds up to 50 messages and follows the order. Signed-in users with the order open get updates on focus and every 12 seconds while the tab is visible.

Common phrases are translated locally. Custom messages use the browser’s English and Hindi translation model where available. If translation fails, the request can still play the structured order details and the app leaves unsent messages in the editor. Try Chrome with the required language packs. The sample exchange works without a model download. Use fictional information in this prototype.

Custom Hindi playback uses the device voice first. If a Hindi voice is unavailable, the hosted app generates audio from the message text through its own `/api/hindi` function using [eSpeak NG](https://github.com/ianmarmour/espeak-ng.js). The function returns audio without saving it. This fallback needs the Vercel functions runtime. The sample exchange includes recorded Hindi audio.

Use **Try as a guest** on either login screen to explore the six sample products. Guest workspaces share data in the same browser. Changes persist across refreshes until you reset the demo or clear site data.

## Prototype scope

Signed-in accounts use server-side password hashing, separate seven-day sessions per role and a private Vercel Blob store. Signed-in buyers see published designs from artisan accounts. A new marketplace starts empty. Listing photos are accessible by URL. Removing a listing keeps existing order records. The server checks ownership for listing changes and restricts each request to its buyer and artisan.

Use fictional details, non-sensitive photos and a unique test password. This small hackathon prototype has no password recovery, identity verification or production abuse controls. Payments, carrier references and delivery events are simulated. Guest and guided data are separate from signed-in accounts.

The [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) uses hi-IN where supported. Use localhost or HTTPS and allow microphone access. The browser may send audio to its recognition provider. The parser supports common Hindi number words, digits and embroidery terms. Always review the fields. Typed entry works independently.

## Tools and credits

Built with [React](https://react.dev), [Vite](https://vite.dev), [Lucide](https://lucide.dev) and [Fontsource](https://fontsource.org) packages for DM Sans and EB Garamond. Imagery generated with OpenAI ImageGen. Developed with OpenAI Codex.

The Hindi fallback recordings in [public/hi](public/hi) were generated from original prompts with Piper and the [Priyamvada Hindi voice](https://huggingface.co/rhasspy/piper-voices/blob/main/hi/hi_IN/priyamvada/medium/MODEL_CARD) trained by PravalX. These recordings are provided under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) for this noncommercial prototype. The recordings were trimmed and encoded as MP3. The number words were combined into a single file. Replace these recordings before commercial use.

