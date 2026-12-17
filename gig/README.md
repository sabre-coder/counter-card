# Gig Sign · Printable QR tip jar or music sign

[Open the free editor](https://sabre-coder.github.io/gig-sign/) · [Try the sample PDF](example.pdf) · [Folding guide](../README.md#music-table-tents) · [Terms](../LICENSE.md)

Create a folded table sign for a show or a merch table. One sheet makes two upright faces. The example uses reserved example.org destinations, so it can be tested without any payment service. Both editions work with your own reusable PNG export, including its white border.

- **Same code on both sides** is free. The one-code file is `free.html`. Its PDF and PNG matched the same settings in the offline editor in our browser checks.
- **Two different codes** are available in `Gig-Sign.html`. Preview and print the unchanged example for free. Use the [Counter Card licence](../README.md#licence-payment-requests) to make two-destination signs for yourself or your business. A confirmed payment for either 1.0 editor covers both. The checkbox records your selection only in the current tab.

A square static PNG must be 128 to 4,096 pixels on each side and at most 4 MiB. Use a black symbol on white with [four clear modules around it](https://www.qrcode.com/en/howto/code.html/index.html). The printed symbol size depends on the supplied border. Prefer clear, short destinations.

The app checks image structure and contrast. It cannot check where a code leads. Scan with a trusted device and check the destination or recipient independently. Avoid temporary invoices, private codes and credentials. A printed Bitcoin address can [expose transaction history](https://bitcoin.org/en/protect-your-privacy). [Check for tampering](https://consumer.ftc.gov/consumer-alerts/2023/12/scammers-hide-harmful-links-qr-codes-steal-your-information) and keep the printed codes in sight at your event. Verify that your provider allows public reuse.

## Check your download

Save the editor, sample PDF and checksum list from the [release](https://github.com/sabre-coder/counter-card/releases/tag/gig-v1.0.0) in one folder. On macOS run `shasum -a 256 -c GIG-SHA256SUMS`. On Linux run `sha256sum -c GIG-SHA256SUMS`. A digest check detects a mismatch with the list. Always check the project source first.

## Build and test

From this directory, with Python 3.9+ and Node.js 22+, run the following.

```sh
python3 -IB build.py
python3 -IB test_gig.py
node --test layout.test.cjs ../test/model.test.cjs
```

The builder reuses Counter Card’s original [PNG validation and PDF writer](../editor/model.js) with a 7 × 10 inch image measurement. It checks the source digest and adjusts only the sheet dimensions. A single-sided sheet holds two 4-inch panels and two 1-inch base tabs. The print width is 7 inches. The back rotates around the centre crease, keeping the two destinations apart.

We tested Chrome on macOS with fictional codes, A4 and Letter files. Apple’s native QR reader recovered both destinations in the expected positions after rasterising the PDFs and from full-size PNGs. The physical fold, print quality, audience scanning distance and other browsers remain untested. Independent project made with AI assistance.
