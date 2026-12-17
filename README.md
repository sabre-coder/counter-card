# Counter Card

**Print a free QR sign in your browser**

- [Make a flat 5 × 7 inch sign](https://sabre-coder.github.io/qr-sign/) for a shop counter or market stall.
- [Make a folding table tent](https://sabre-coder.github.io/gig-sign/) with the same code on both sides. [See folding instructions](#music-table-tents).

Bring a reusable square QR image or try the example. Both web editors work locally in the tab and can save a print-ready PDF. The downloads below also work offline and include a two-destination layout.

## Flat counter signs

Use the flat sign to share a café menu, an artist’s catalogue or a review page. The editor is one offline file. There are no accounts, redirects or upload steps.

[**Download Counter-Card.html**](https://github.com/sabre-coder/counter-card/releases/download/v1.0.0/Counter-Card.html) · [See a two-code PDF](sample.pdf) · [Release and checksums](https://github.com/sabre-coder/counter-card/releases/tag/v1.0.0)

![Counter Card editor showing a citrus menu with a QR code for example.org](preview.png)

## Make your sign

1. Open the [free editor](https://sabre-coder.github.io/qr-sign/) or save the HTML file and open it in a current desktop browser. Try the example first. It uses reserved example.org links.
2. The free sign is portrait. The download also offers two codes in landscape. Choose citrus, berry or black ink. The artwork changes around the code.
3. Choose a **public, reusable QR image** from your provider. Use a square PNG, 128–4,096 pixels per side, up to 4 MiB. Use a dark code on white with a clear border. Keep the entire image intact.
4. Replace the display name and add a recognisable destination or recipient under each code. Scan every image and verify it points to the correct place before confirming the preview.
5. Save a lossless 300 ppi PNG or select A4 or US Letter for a PDF. Print the PDF at actual size and cut at the corner marks. Scan again on paper before display.

The sample footer changes when you customise the sign. Your edits last only while the tab is open. Saved files and printed copies contain the codes.

## Music table tents

[**Download Gig Sign**](https://github.com/sabre-coder/counter-card/releases/download/gig-v1.0.0/Gig-Sign.html) · [Print the sample PDF](gig/example.pdf) · [Release and checksums](https://github.com/sabre-coder/counter-card/releases/tag/gig-v1.0.0)

One side can point to a tip jar. Turn the sign round for the new single, a gig calendar or a merchandise page. One QR code repeated on both sides is free. Two different codes share the [Counter Card licence](#licence-payment-requests). If you have that licence, there is nothing more to pay.

![Gig Sign editor showing the front of a fictional band's tip sign with an example.org code](gig/preview.png)

1. Open the [free editor](https://sabre-coder.github.io/gig-sign/) or open `Gig-Sign.html` offline. Try the fictional example first. For your own sign add a band name, a headline and a reusable public QR image from your provider. Include a recognisable destination. Check the preview and scan each code.
2. Choose **Save sheet PDF**. Print one side at actual size on stiff A4 or US Letter paper. Each face is 7 × 4 inches. The 300 ppi PNG includes the whole 7 × 10 inch rectangle.
3. Cut out the single rectangle. Keep the short tabs. Fold the printed sides outward at the centre so that the upside-down panel comes upright on the back.
4. Fold each tab in at its dashed line to make a flat base. Tape the two edges together. Stand where a visitor would be and scan each face in the venue lighting. Make sure each screen shows the intended destination or recipient before you leave the sign out.

The [guide and checks](gig/README.md) cover print limits, verification and rebuilding. The app lays out images locally. It has no wallet connection or link-shortening service.

## Free and paid use

| What you need | Terms for version 1.0 |
| --- | --- |
| One destination, such as a menu or catalogue | Free for your own personal or business signs |
| A preview of two destinations or the unchanged sample | Free |
| Two destinations on one sign, including the flip side of Gig Sign | One licence per creator or business. Unlimited signs for your own use |

### Licence payment requests

For your own two-code signs choose **one** payment below. The optional licence dialog in the offline editor contains matching QR requests. No wallet connection, activation server or automatic checks. Network fees are additional. Review the full address, amount, network and fee in a trusted wallet. Transfers may be irreversible. Keep your confirmed transaction record and select the licence box when exporting. Returning customers do not pay again for the same licence.

| Network | Amount | Recipient |
| --- | ---: | --- |
| Bitcoin mainnet | 4,800 sats (0.000048 BTC) | `bc1qgrl4xqvdu03hwacv02jtky4cp6yls0fq05mywx` |
| Ethereum mainnet, chain 1 | 0.0016 native ETH | `0xb67072a78A7a59B9cD2d50605595d1Da4332b65F` |

See the [full licence](LICENSE.md). The payment requests are separate from the sign. The editor never inserts a licence request into your artwork.

## Check before displaying

The editor lays out pixels. It cannot validate a destination, match a recipient to a label or process a transaction. Use only public codes intended for repeated display. Keep recovery material, logins, private codes and expiring invoices out. Review your provider’s privacy guidance, especially before publishing a [reused Bitcoin address](https://bitcoin.org/en/protect-your-privacy).

For a sharp result, use an original PNG export. Avoid screenshots containing text. The layout keeps a [clear margin around a square QR symbol](https://www.qrcode.com/en/howto/code.html/index.html). Scan the printed copy at the expected distance. Check the domain or recipient and any amount without completing a transaction. Inspect the sign regularly for [replacement stickers](https://consumer.ftc.gov/consumer-alerts/2023/12/scammers-hide-harmful-links-qr-codes-steal-your-information).

## Inspect or rebuild

The printable page contains a hashed inline script and local artwork. Its content security policy blocks network connections. The source uses native browser canvas, PNG and PDF output. No package installation is needed.

```sh
python3 -IB build.py
node --test test/model.test.cjs
shasum -a 256 -c SHA256SUMS
```

The reference browser was Chrome on macOS. Physical printers and other browsers have not been verified. An independent scanner recovered the expected destinations from ten test outputs, including A4, US Letter and black ink. Always check your own files.
