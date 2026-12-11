# কুটিরশিল্প · Kutirshilpo

## Run locally

Use Node.js 22 or newer, npm, and a running PostgreSQL server. In pgAdmin 4, connect to localhost on port 5432 as postgres. Under Databases, choose Create → Database and enter **kutirshilpo_db**.

Open the included .env in a text editor. Replace [YOUR_POSTGRES_PASSWORD] in DATABASE_URL with the URL-encoded database password. Generate a signing key with the following command and copy its output into JWT_SECRET.

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

To create the first administrator, set ADMIN_PHONE to an unused local Bangladeshi mobile number and ADMIN_PASSWORD to a unique password of at least 12 characters (maximum 72 UTF-8 bytes). Both bootstrap values can be removed after seeding. The seed preserves existing accounts and inventory.

```sh
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open http://localhost:3000/login. Admins land on /admin and customers on /profile. In pgAdmin, refresh kutirshilpo_db → Schemas → public → Tables. Unique fields already have PostgreSQL indexes. The supplied archive contained a SQLite schema and six catalog seed rows. It contained no populated database or historical store.json.

## Customer accounts and guest claims

A first guest checkout creates a passwordless customer in the order transaction. Repeat guest orders use the same normalized phone. Registered customers sign in to use their phone at checkout. To claim a guest account, contact the shop. Staff must call the number recorded on the order and verify control. On the server, while connected to the verified customer, run the following command with their number.

```sh
npm run profile:claim -- 017XXXXXXXX
```

Deliver the code privately to that number. The customer enters it at /claim with a new password. Codes expire after 15 minutes, each new code replaces the previous one, and a successful claim clears the digest. The application has no external SMS integration.

The profile refreshes orders every 30 seconds while visible. Admins can update fulfillment, payment verification and courier tracking at /admin/orders. Mobile payments require manual reconciliation against the merchant account before an admin selects PAID.

## Deployment and verification

Use HTTPS in production. Start with npm run build followed by npm start. The included HTTP entry point obtains the client IP from the socket and binds to loopback by default. To use a reverse proxy, configure it to overwrite X-Real-IP and block direct access to the app before enabling TRUST_PROXY. The signup and login windows each allow 25 attempts per source per 15 minutes. A separate per-account lock starts on the fifth consecutive failed login. Set HOSTNAME_BIND and PORT in the process environment to change the listener.

Only public/ is an asset directory. Serve the application through its HTTP entry point. Preserve .env outside public/ and keep .env.example free of credentials. Product photos support packaged catalog graphics and HTTPS links to the two approved Postimages hosts.

For the checkout regression suite, point DATABASE_URL at a disposable database whose name ends in _test, run npx prisma db push and npm run db:seed, then npm run test:checkout. The suite creates test orders, vouchers and customers and changes stock in that database.
