<script lang="ts">
  import { POSTS } from '$lib/posts'
</script>

<h1>A2UI blog example</h1>
<ul>
  {#each POSTS as post (post.slug)}
    <li><a href="/blog/{post.slug}">{post.title}</a></li>
  {/each}
</ul>
