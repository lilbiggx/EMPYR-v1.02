import { hashPassword } from "./devAuth.mjs";
const [name, pw] = process.argv.slice(2);
if (!name || !pw || pw.length < 10) { console.error("Usage: npm run hash-password -- <tester-name> <password (10+ chars)>"); process.exit(1); }
console.log(`${name.toLowerCase()}:${hashPassword(pw)}`);
