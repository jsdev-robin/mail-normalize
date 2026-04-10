# mail-normalize

A lightweight Node.js library to normalize and sanitize email addresses.  
Handles Gmail and Hotmail/Outlook aliases and validates email format.

## Installation

```bash
npm install mail-normalize
# or
pnpm add mail-normalize
yarn add mail-normalize

```

## Usage

```typescript
normalizeEmail('  User+Newsletter@GoogleMail.COM  ');
// → "user@gmail.com"

normalizeEmail('j.o.h.n@gmail.com');
// → "john@gmail.com"

normalizeEmail('me-spam@yahoo.com');
// → "me@yahoo.com"

normalizeEmail('alice+promo@outlook.com');
// → "alice@outlook.com"

normalizeEmail('invalid@@example.com');
// → null

normalizeEmail('user@xn--n3h.com');
// → "user@☃.com"  (IDN decode)

// Opt out of alias stripping when you need the original tag
normalizeEmail('me+tag@gmail.com', { removeAliases: false });
// → "me@gmail.com"  (dots still removed, alias kept)
```
