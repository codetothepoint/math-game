# Publishing, and GitHub's settings

What the owner does on GitHub himself. How it works: `specs/platform/web/README.md` "Checks", "Deploy" and "The old address"; why: `specs/decisions/0006-pwa-first.md`.

Nobody else makes, sees or stores the key: no session asks for it, and it is in no file, pull request or chat.

## The key

The publish step needs a key that can change countless-worlds and nothing else.

1. GitHub › your picture › **Settings** › **Developer settings** › **Personal access tokens** › **Fine-grained tokens** › **Generate new token**.
2. Name: math-game publish. Expiration: No expiration.
3. Repository access: **Only select repositories**, and only countless-worlds.
4. Permissions: **Contents**, Read and write.
5. **Generate token**, and copy it.
6. In math-game: **Settings** › **Secrets and variables** › **Actions** › **New repository secret**, named `APP_DEPLOY_TOKEN`.

If publishing ever fails with "Not published", the key was deleted or has run out: make a new one the same way, save it under the same name, and then publish again: **Actions** › **web** › the failed run › **Re-run jobs** › **Re-run all jobs**. To stop publishing at once, delete the token.

## The order, once

1. The first publish to countless-worlds.
2. Pages on, as below, and the new address tried on the phone.
3. Only then the page at the old address that says the game has moved.
4. Every phone or tablet with the old icon opens it once, and gets the new icon.
5. math-game becomes private.

## Pages, once

In countless-worlds, **Settings** › **Pages** › Source: **Deploy from a branch** › Branch: **main**, folder **/ (root)** › **Save**.

## Making math-game private, once

Only as the last step of the order above.

In math-game: **Settings** › **General** › **Danger Zone** › **Change visibility** › **Private**.

What it changes: the page at the old address stops; GitHub's minutes start to count (12 US dollars' worth a month are free, and runs stop until the next month when they are used up); nobody else can read the code, the specs, the pull requests or the history any more. Copies someone made before stay with them.
