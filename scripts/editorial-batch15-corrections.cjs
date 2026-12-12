const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
module.exports=({key,draft,replace})=>{
 const paragraph=(needle,value)=>{const $=load(draft.bodyHtml),p=$('p').filter((_i,e)=>$(e).text().includes(needle));if(p.length!==1)throw Error('Expected one reviewed paragraph: '+key+' '+needle);p.replaceWith('<p>'+value+'</p>');draft.bodyHtml=$('body').html();};
 const append=value=>{draft.bodyHtml+=value;};
 if(key==='bituinslots'){
  draft.title='Safer Play: Reading Game Artwork and Setting Personal Limits';
  paragraph('When you come across a game',"A promotional image, screenshot or paytable graphic can show a theme, a printed title or particular rule labels. It is still worth separating what is actually visible from what you infer. One image does not establish a complete current rule set, the operator's applicable configuration, or availability to a reader in the Philippines. Read a feature explanation alongside the relevant rules rather than turning a visual impression into an expected result.");
  paragraph('Game descriptions and feature lists',"Provider descriptions can help explain documented mechanics, but a description does not guarantee a winning outcome or establish that a particular service is available to you. Use the image to identify questions worth checking, and keep the question of participation separate from understanding the artwork.");
 }
 if(key==='mindanaoslots'){
  draft.summary='How Mindanao Slots separates page-visit statistics, server access information and private editorial messages, and why external websites have their own data practices.';
  paragraph('The site uses Umami visit statistics',"The site uses <strong>Umami visit statistics</strong> to understand readership, including page visits. The web server also processes technical access information when delivering content. These are distinct from a message you deliberately submit: message text is not included in Umami tracking events, but a submitted message is stored for editorial review.");
  paragraph('Some readers arrive from external pages',"An external page may describe account features, payment services or promotions. Those statements belong to its operator. Following a reference from this information site does not transfer this site's contact-form arrangements or privacy explanation to that destination.");
 }
 if(key==='mutyaslots'){
  draft.title='Safer Reading at Mutya Slots: Editions, Expectations and Personal Boundaries';
  replace('Game titles sometimes have multiple versions—updated releases, regional variants, or sequels with modified mechanics—and applying one edition\'s rules to another can lead to incorrect expectations.','A familiar name is not enough to decide that two descriptions concern the same release or configuration. A mismatch may also be a listing error or outdated wording; it does not prove a new edition.');
  paragraph('Check the provider\'s own documentation',"Compare the full printed title, credited provider and applicable rules. Where version or edition labels are supplied, retain them rather than treating a sequel's description as interchangeable with the original. A logo or matching name helps identify the subject, but does not authenticate the business presenting it.");
  draft.bodyHtml=draft.bodyHtml.replace(/<h3>Practical Steps<\/h3><ul>[\s\S]*?<\/ul>/,'<h3>A Boundary Is Separate from a Rule</h3><p>In a hypothetical reading example, a reader understands the condition for a bonus feature but has already reached a personal time limit. Understanding that feature does not give a reason to extend the session or recover money already lost. A rule describes a condition in the game; a personal boundary concerns whether to continue at all.</p>');
 }
 if(key==='perlasslots'){
  replace('Choose a budget you are comfortable losing entirely, and do not exceed it.','Keep essential expenses outside any spending allocation, and do not increase the limit to recover earlier losses.');
  replace('Raising wagers to recover money already lost is a pattern linked to harm, not a viable strategy.','Do not increase wagers or extend a session to try to recover money already lost.');
 }
 if(key==='talaslots'){
  draft.summary='Reading without a gaming account, Umami visit statistics, private messages and external links: the separate data-handling contexts on Tala Slots.';
  paragraph('The site has no mechanism for processing such data',"Do not enter passwords, identity documents or payment details into this website. The contact form accepts free text, so it can receive sensitive information if you type it there. That is a reason to keep such details out of the message, rather than a claim that receiving them is technically impossible.");
  paragraph('The form accepts messages between',"For a correction or editorial concern, use the <a href=\"/contact\">contact page</a>. It accepts a message of 5 to 4,000 characters and an optional name of up to 80 characters. There is no email field. A form-security cookie has a six-hour lifetime; that lifetime is not a deletion schedule for a submitted message.");
  const $=load(draft.bodyHtml);$('dt').filter((_i,e)=>$(e).text()==='Does the site sell or share my data?').each((_i,e)=>{$(e).text('Does excluding message text from analytics mean it is not stored?');$(e).next('dd').text('No. Submitted messages are retained privately in the management system for administrators to review. This is separate from Umami tracking events.');});draft.bodyHtml=$('body').html();
 }
 if(key==='saganaslots'){
  draft.summary='How Sagana Slots uses visit statistics and technical access information, handles private editorial messages, and separates its information pages from external operators.';
  paragraph('Umami is a privacy-focused analytics tool',"The site uses <strong>Umami visit statistics</strong> to understand page readership. Message text is excluded from tracking events. This statement concerns the site's analytics integration; it is not a promise that the website processes no personal information or that every external destination follows the same practice.");
  paragraph('If a page you are reading ever appears',"Keep passwords, identity documents and payment details out of this site's free-text contact form. If another page asks for them, check the destination and purpose before proceeding; an unexpected request is a reason to stop and investigate, not proof of who operates that page.");
  paragraph('Sagana Slots exists to publish information. It collects only',"Sagana Slots publishes information and uses visit statistics. The optional contact name and message are a separate submission stored privately for editorial review. Exclusion from analytics does not mean that a message is never received or retained.");
 }
 if(key==='visayasslots'){
  paragraph('The editorial team does not claim hands-on testing',"Articles are managed individually and may be corrected or updated. A description should be read as reference information rather than evidence of a playing test or a predicted result. The site uses Umami visit statistics; contact-message text is excluded from tracking events and is handled separately as a private editorial submission.");
 }
 if(key==='liwaywaybet'){
  draft.title='Reading Liwayway Bet: Source Context, Editorial Scope and Updates';
  draft.summary='How to distinguish source references, game descriptions and operator terms when reading Liwayway Bet, with information about editorial updates and contact messages.';
  paragraph('Each editorial article begins with reference material',"Reference material provides context for the articles. A source's promotions, payment conditions, identity checks and operating terms describe that source's services; they do not establish the same services on Liwayway Bet. Keep the owner of a claim clear before applying it to an account elsewhere.");
  paragraph('Collected material is restructured and rewritten',"The site presents information in Philippine English for readers in the Philippines. Editing aims to explain the subject clearly and distinguish archived operator claims from current verified details. A source's promotional tone or a deadline printed in its archive should not be read as an offer or commitment by this information website.");
  paragraph('Before publication, every article is checked',"The website's scope provides a boundary for reading an article: it does not operate games, create player accounts, accept deposits or wagers, or process withdrawals. A game or studio name identifies the subject; it does not establish a partnership or local availability. If a detail is unclear, compare the applicable provider information or report the passage for review. This description does not certify that every page has completed the same review process.");
  replace('Umami for anonymous visit statistics','Umami for visit statistics');
 }
 if(key==='amihanbet'){
  replace('<h2>A Common Misreading: Rules as Promises</h2>','<h2>A Possible Misreading: Rules as Promises</h2>');
  paragraph('Marco\'s error is understandable',"In this hypothetical example, Marco has turned the existence of a feature into an expectation about his session. Keep the documented condition attached to its effect. A short rule description by itself does not establish when the condition will arise, how often it will benefit a particular reader, or whether participating is appropriate.");
  paragraph('The source material advises seeking support',"If an activity is causing distress or financial pressure, step away and seek support from someone you trust. The operator-support guides on this site explain account-service channels; they are not a counselling service or a substitute for personal support.");
 }
 if(key==='silakbobet'){
  draft.summary='Questions about the purpose of Silakbo Bet, its information-only pages, external operator terms, editorial corrections and visit statistics.';
  replace('It does not host, operate, or provide access to any game.','It does not operate games or accept wagers. The pages and internal links provide reading material.');
 }
 if(key==='ligayaslots'){
  paragraph('Umami is designed as a privacy-oriented analytics tool',"Ligaya Slots uses <strong>Umami visit statistics</strong> to understand page readership. The text submitted through the <a href=\"/contact\">contact form</a> is not included in Umami tracking events. The message is still received and stored in the private management system for editorial review; these are separate uses of information.");
  paragraph('Like virtually every website on the internet',"When a browser requests content, the web server processes technical access information to handle the request. This is separate from the visit-statistics integration and from the text deliberately submitted in an editorial message. None of these layers requires a gaming account on Ligaya Slots.");
  paragraph('A security cookie on this site expires after six hours',"The contact form accepts an optional name of up to 80 characters and a message of 5 to 4,000 characters. There is no email field. Its form-security cookie has a six-hour lifetime and can be renewed when the form is loaded again. Cookie expiry does not imply that submitted messages are deleted at that time.");
 }
 if(key==='luzonslots'){
  paragraph('Yet the moment the page loads',"Imagine opening a Luzon Slots article without registering or supplying payment information. Delivering the page still requires the web server to process access information. The site also uses Umami visit statistics; whether a particular analytics request is sent can depend on browser settings and blocking. This is separate from information deliberately entered into the contact form.");
  paragraph('The server logs exist to deliver the page correctly',"When the server delivers a page, it processes technical access information associated with the request. This is a different layer from Umami visit statistics. Describing these layers does not imply that either layer contains the content of a private message.");
  paragraph('there is no mechanism on the site for you to enter passwords',"Luzon Slots publishes information without requiring a gaming account, sign-in or payment information. It does not accept wagers or deposits, process withdrawals, create gaming accounts, or distribute an independent app. Its contact form accepts free text, so avoid including passwords, identity documents or payment details in that text.");
  paragraph('A security cookie is set for six hours',"The <a href=\"/contact\">contact form</a> accepts a message of 5 to 4,000 characters and an optional name of up to 80 characters. There is no email field. A form-security cookie has a six-hour lifetime; that is separate from message storage. The form is for editorial feedback, not operator account recovery or payment processing.");
  replace('<h3>Does Luzon Slots track what I type in the contact form?</h3><p>No. Message text is excluded from Umami analytics events.</p>','<h3>Is contact-message text included in analytics?</h3><p>No. It is excluded from Umami tracking events, while the submitted message is stored privately for editorial review.</p>');
 }
 if(['mindanaoslots','talaslots','saganaslots','ligayaslots','luzonslots'].includes(key)){
  append('<h2>Private Editorial Messages</h2><p>A message and any optional name are retained in the private site management system, where website administrators can review feedback and follow up on corrections. This is not a public comment board. No email address is requested by the form, and without a return contact the team cannot reply directly; a correction may instead appear on the relevant page. Do not send sensitive account, identity or payment information.</p><p>Message storage and form-security cookies serve different purposes. The cookie lifetime is not a promised retention period for messages or access logs. This notice does not specify a fixed deletion schedule for those records.</p>');
 }
};
