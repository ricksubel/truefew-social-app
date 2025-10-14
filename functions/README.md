Deploying the Currents API proxy

1. Set the Currents API key in Firebase Functions config (replace <KEY>):

   firebase functions:config:set currents.key="<KEY>"

2. Deploy functions and hosting together:

   firebase deploy --only functions,hosting

3. After deployment the client can request news via the hosted path:

   /api/news?keywords=your+keywords&language=en&page_size=20

Note: Keep the API key secret and do not embed it into client-side JS.
