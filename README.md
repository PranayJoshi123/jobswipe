# JobSwipe

Swipe through real job openings matched to your skills. Openings come from the public career-page feeds of companies on Greenhouse, Lever, Ashby and (where servers are allowed) Workday, plus Remotive (and LinkedIn/Indeed/Glassdoor through JSearch if a key is set).

## Run locally

```bash
npm install
npm run dev
```

No configuration is needed locally: data is stored in `./data/pg`. See `.env.example` for production and optional settings.

## Applying

Greenhouse, Lever, Ashby and Workday only accept API submissions from the employer, so a server cannot submit on a candidate's behalf. The browser extension in `extension/` fills in the company's own form in the user's browser and attaches their resume; the user reviews it and submits. The application is marked "Applied" when the company's confirmation page appears.

Install it in desktop Chrome or Edge: open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and select the `extension` folder.
