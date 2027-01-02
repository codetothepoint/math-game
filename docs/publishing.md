# Publishing, and GitHub's settings

What the owner does on GitHub himself. How it works: `specs/platform/web/README.md` "Checks", "Deploy" and "The old address"; why: `specs/decisions/0006-pwa-first.md`.

Nobody else makes, sees or stores the key: no session asks for it, and it is in no file, pull request or chat.

## The key

The publish step needs a key that can change math-game-app and nothing else.

1. GitHub › your picture › **Settings** › **Developer settings** › **Personal access tokens** › **Fine-grained tokens** › **Generate new token**.
2. Name: math-game publish. Expiration: No expiration.
3. Repository access: **Only select repositories**, and only math-game-app.
4. Permissions: **Contents**, Read and write.
5. **Generate token**, and copy it.
6. In math-game: **Settings** › **Secrets and variables** › **Actions** › **New repository secret**, named `APP_DEPLOY_TOKEN`.

If publishing ever fails with "Not published", the key was deleted or has run out: make a new one the same way and save it under the same name (**Update secret**). To stop publishing at once, delete the token.

## Pages, once

After the first publish: in math-game-app, **Settings** › **Pages** › Source: **Deploy from a branch** › Branch: **main**, folder **/ (root)** › **Save**.

## Making math-game private, once

Only after the new address works and every phone or tablet that has the old icon has opened it once since the old address began to say that the game has moved.

In math-game: **Settings** › **General** › **Danger Zone** › **Change visibility** › **Private**.

What it changes: the page at the old address stops; GitHub's minutes start to count (12 US dollars' worth a month are free, and runs stop until the next month when they are used up); nobody else can read the code, the specs, the pull requests or the history any more. Copies someone made before stay with them.
