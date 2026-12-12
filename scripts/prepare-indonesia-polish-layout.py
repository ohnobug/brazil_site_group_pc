"""Replace only the homepage presentation, retaining all published body slots and routes."""
from pathlib import Path
root=Path(__file__).resolve().parents[1];p=root/'views/nusantara3/layout.ejs'
text=p.read_text(encoding='utf-8')
start=text.index("<% if(page==='home'){")
end=text.index("<% }else if(page==='article'&&selected){",start)
text=text[:start]+"<% if(page==='home'){ %>\n<%- include('home') %>\n"+text[end:]
text=text.replace('<p class="r-eyebrow"><%= ui.audience %></p>','')
text=text.replace('<%= heading %></h1>','<%= heading.split(\' · \')[0] %></h1>')
text=text.replace('<p class="r-eyebrow"><%= ui.audience %> / <%= profile.name %></p>','')
p.write_text(text,encoding='utf-8')
story="""<% const art=visual(e); %>
<article class="r-card"><a class="r-card-image" href="<%= e.path %>" tabindex="-1" aria-hidden="true"><img src="<%= art.small %>" alt="" width="600" height="400" loading="lazy"></a><div class="r-card-copy"><span class="p-topic-label"><%= topicName(e) %></span><h3><a href="<%= e.path %>"><%= e.gameName||e.title.split(' · ')[0] %></a></h3><p><%= excerpt(e) %></p><a class="r-read" href="<%= e.path %>">Baca panduan</a></div></article>
"""
(root/'views/nusantara3/story.ejs').write_text(story,encoding='utf-8')
print('Installed content-driven home and quieter reading headers')
