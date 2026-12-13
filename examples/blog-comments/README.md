# Blog comments (A2UI SvelteKit example)

A SvelteKit blog where each post's title and body are plain
server-rendered HTML (visible in view-source, no WebSocket involved),
and the comment form below each post is agent-generated: the form
fields, the existing comment list, and what happens on submit are all
data the agent pushes over the A2UI protocol via `A2UIRenderer` - the
client has no comment-storage logic of its own.

> **Note:** `@ainative/ai-kit-svelte-a2ui` is not yet published to npm.
> Until it is, build and link it from the repo root first:
>
> ```bash
> cd ../../..          # repo root
> npm run build
> npm link
> cd examples/blog-comments/client
> npm link @ainative/ai-kit-svelte-a2ui  # also installs every other dependency
> ```
>
> Don't run a plain `npm install` here first - npm tries to resolve
> `@ainative/ai-kit-svelte-a2ui` from the registry and 404s before it
> gets a chance to honor the link.

## Run it

In one terminal, start the agent:

```bash
cd agent
pip install websockets
python server.py
```

In another terminal, start the client:

```bash
cd client
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`), click
a post title, then scroll down to the comments. View source on the
post page to confirm the title and body are there without running any
JavaScript - only the comment section is populated by the agent after
the page loads and the WebSocket connects.

Type a name and comment, click "Post comment"; it appears in the list
immediately and the agent keeps it for the life of its process (restart
the agent to reset the comments back to the one seed comment).
