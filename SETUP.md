# Venture Daily: setup

You need the laptop for part 1 only. After that, everything runs on GitHub's servers and your iPhone.

## 1. Put it online (laptop, about 10 minutes)

1. Sign in at github.com and create a new repository named `venture-daily`. Make it **Public**, and do not add a README.
2. On the empty repository page, click **uploading an existing file**.
3. Open the `VentureDaily` folder, select everything inside it, including the `.github` folder, and drag it onto the page. Click **Commit changes**.
4. Go to **Settings > Pages**. Under *Build and deployment*, set *Source* to **GitHub Actions**.
5. Go to **Actions > Daily update > Run workflow**. Wait for the green tick. An earlier run may show a red cross, because Pages was not switched on yet. You can ignore it.

Your app is now at `https://YOUR-USERNAME.github.io/venture-daily/`

## 2. Install it on the iPhone (iOS 16.4 or later)

1. Open that address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Open **Venture Daily** from the Home Screen.

## 3. Turn on notifications (iPhone)

1. In the app, tap **Settings**, then **Turn on notifications**, and allow them.
2. Tap **Copy setup code**.
3. In Safari, open your repository on github.com and go to **Settings > Secrets and variables > Actions > New repository secret**.
4. Name: `PUSH_SETUP`. Secret: paste the code. Save.
5. Go to **Actions > Weekly notifications > Run workflow** and leave it on *test*. Your phone should show a message within a minute or two.

Treat the setup code like a password. Paste it only into that secret, never into a file.

## What happens by itself

| When (South African time) | What |
| --- | --- |
| Every day, about 05:17 and 15:37 | News, investment news and opportunities are refreshed |
| Every second Monday, from 28 December 2026 | Eight new true stories and a new set of videos. Earlier ones stay in the app |
| Every Monday | A new principle, a new business problem and a new motivation message |
| Monday, about 06:23 | Motivation notification |
| Friday, about 16:23 | The week's opportunities notification |

GitHub sometimes starts scheduled jobs late.

**App updates:** you do not have to do anything on the phone. When a file changes in this repository, GitHub publishes it, and the app fetches the new version the next time you open it. If you still see the old one, close the app fully and open it once more.

## If something stops

- **Old news:** open the Actions page. GitHub also emails you when a run fails.
- **No notifications:** in the app, go to Settings > Set up again, then replace the `PUSH_SETUP` secret.
- **Before deleting the app or changing phones:** go to Settings > Copy backup. Your notes, answers, games and finance figures are stored only on the phone.

## Changing the content

- Lessons: `site/content/principles.js`. Weekly principles and investing lessons: `site/content/principles2.js`
- People: `site/content/people.js`
- Long case studies: `site/content/problems.js`. Endless cases: `site/content/cases.js`
- Games: `site/content/game.js`
- My finances and Investments: `site/content/money.js`
- Videos, funding directory and ideas: `site/content/library.js`
- Weekly motivation: `site/content/motivation.json`
- News, opportunity, story and video sources: the top of `scripts/update.py`
