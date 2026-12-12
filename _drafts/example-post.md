---
# A template for new blog posts. Files in _drafts/ are never published.
#
# To publish a post:
#   1. Copy this file to _posts/ and rename it YYYY-MM-DD-short-title.md
#      (the date in the file name is the publication date).
#   2. Edit the front matter below and write the post in Markdown.
#   3. Commit and push; the site rebuilds automatically.
#
# Preview drafts locally with: bundle exec jekyll serve --drafts
title: "Your post title"
description: One sentence that summarizes the post; shown in the blog list.
tags: [notes] # lower-case, hyphenated, e.g. [reinforcement-learning, neuroscience]
categories: []
# featured: true          # pin the post to the top of the blog list
# giscus_comments: true   # enable comments (fill in the giscus settings in _config.yml first)
# toc:
#   sidebar: left         # show a table of contents next to the post
---

Start writing here. Regular Markdown works: **bold**, _italic_, [links](https://example.com), lists, and tables.

<!-- Images: put the file in assets/img/ and reference it like this:
![A description of the image](/assets/img/your-image.png)
-->

Math is rendered with MathJax, inline like $$ \mathbb{E}[r_t] $$ or as a block:

$$
V^\pi(s) = \mathbb{E}_\pi \left[ \sum_{t=0}^{\infty} \gamma^t r_t \mid s_0 = s \right]
$$

Code blocks get syntax highlighting:

```python
import jax.numpy as jnp

def discounted_return(rewards, gamma=0.99):
    return jnp.sum(rewards * gamma ** jnp.arange(len(rewards)))
```

> Block quotes are styled too.
