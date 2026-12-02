---
title: "Publications"
permalink: /publications/
---

You can also find my articles on [my Google Scholar profile]({{ site.googlescholar }}).

<ul class="publication-list">
{% for pub in site.publications reversed %}
  <li>
    <a href="{{ pub.url | relative_url }}"><strong>{{ pub.title }}</strong></a>
    <span class="publication-meta">{{ pub.date | date: '%Y' }}{% if pub.venue %} · {{ pub.venue | markdownify | strip_html | strip }}{% endif %}</span>
    {% if pub.citation %}<span class="publication-citation">{{ pub.citation }}</span>{% endif %}
  </li>
{% endfor %}
</ul>
