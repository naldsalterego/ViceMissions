# Deploy
1. Push this folder to a new GitHub repo.
2. Netlify > Add new site > Import from Git. Settings come from `netlify.toml`.
3. Logins are built in (NaldZ and Kmxss). Optionally override them with the variables in `.env.example`.
4. Open the site on both phones, sign in, then Add to Home Screen (iOS: Safari Share menu; Android: Chrome > Install app).
Local: `npm i -g netlify-cli`, run `npm install && (cd client && npm install)`, then `netlify dev`.
Tests: `npm test`. Data lives in Netlify Blobs (store `vice-missions`): no outside database.
