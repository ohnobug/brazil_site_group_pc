// Root read all24 full captures, English bodies, titles and summaries. Source-bound corrections only.
module.exports=({input,draft})=>{
 const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
 const replace=(a,b)=>{if(!draft.bodyHtml.includes(a))throw Error('Frozen wording changed: '+input.id+' '+a.slice(0,80));draft.bodyHtml=draft.bodyHtml.replace(a,b)};
 const paragraph=(needle,html)=>{const $=load(draft.bodyHtml),p=$('p').filter((_,e)=>$(e).text().includes(needle));if(p.length!==1)throw Error('Ambiguous paragraph '+input.id+' '+needle);p.replaceWith(html);draft.bodyHtml=$('body').html()};
 const append=s=>{draft.bodyHtml+='\n'+s};
 const form='<h2>Private Editorial Messages</h2><p>The <a href="/contact">editorial contact form</a> accepts an optional name of up to 80 characters and a message of 5–4,000 characters. Submitted names and messages are stored privately for administrators. Message text is excluded from Umami events. There is no email field, attachment, public board, reply thread or guaranteed answer. The form-security cookie of approximately six hours is not a message-retention schedule. Do not submit passwords, verification codes, documents or payment details; this form does not forward requests to an operator.</p>';
 const key=input.id.replace('region_art_','');
 if(key==='harayabet_98d957036cca36'){
  replace('According to the captured page, this site is read-only.','According to the captured page, that source information site was read-only.');
  paragraph('The original Brazilian page references', '<p>The archived Brazilian page references the LGPD and Brazil’s ANPD for data-protection matters. These names are retained as source context, without substituting Philippine legislation or deciding which law or authority applies to a particular reader or complaint.</p>');
  paragraph('Most importantly, never send', '<p>The source warns against sending a password or SMS code, including to someone claiming to be support. For unresolved cases it names consumidor.gov.br in its Brazilian context; this is an archived escalation reference, not a promise that a complaint will be accepted or resolved.</p>');append(form);
 }
 if(key==='harayabet_b82952b97ac953'){
  paragraph('Because no account is needed', '<p>Reading does not require an account or payment information. That does not mean all data is automatic: a reader who chooses the editorial form may submit a name and message, which are stored privately. You can browse guides and directories without submitting them.</p>');
  replace('not legal requirements applicable in the Philippines','not a determination of the legal requirements that apply to a reader');
  replace('The LGPD is Brazilian legislation and does not apply to readers in the Philippines.','The reference is to Brazilian legislation; it is not a ruling on territorial applicability.');
  replace('Messages go to site administrators as private stored text.','Submitted names and messages go to site administrators as private stored records.');
  append('<h2>Four Data-Purpose Rows in the Source</h2><table><caption>Archived 70game account-data purposes</caption><thead><tr><th>Purpose</th><th>Data named by the source</th></tr></thead><tbody><tr><td>Create and maintain an account</td><td>Identification and contact details</td></tr><tr><td>Verify identity and age</td><td>Document and selfie</td></tr><tr><td>Process deposits and withdrawals</td><td>Payment data</td></tr><tr><td>Prevent fraud</td><td>Technical records and transactions</td></tr></tbody></table><p>The source also names legal requirements, including anti-money-laundering duties, and support requests as purposes. These describe the operator’s account processing, not data requested by Haraya Bet.</p><h2>Source Hosting, Sharing and Access Requests</h2><p>The archived notice attributes hosting and protection to Cloudflare, says it uses no remarketing or social-network pixels, and describes international transfers as subject to LGPD conditions. It says disclosure to authorities requires a formal request. Its FAQ also states that data is not sold and sharing is limited to legally permitted cases. Those statements sit alongside its separate necessary-service-provider clause; they should not be reduced to a claim that no provider receives data.</p><p>The source’s information section says that, because it had no form, its records were technical and short-lived. It gives no fixed deletion period. Requests to view or correct gaming-account data go to 70game, which may check identity. That archived no-form statement does not describe this publication’s private editorial form. Its contact and support links are informational guides here.</p>');
 }
 if(key==='harayabet_dc1574656051ba'){
  draft.bodyHtml='<h2>Reading the Archived Feedback Guide</h2>'+draft.bodyHtml;
  replace('gives the reader enough to work with.','helps the reader locate the issue; it does not guarantee reproduction or correction.');
  replace('Everything is reviewed on a case-by-case basis, and individual replies are not guaranteed.','The source describes grouped review, with some suggestions deferred and no guaranteed individual reply.');
  paragraph('Yes. Describing what happened is enough.', '<p>The source advises leaving out personal details. An account-specific case belongs with the operator’s own support channel, where only the necessary account information should be supplied. This publication’s editorial form does not ask for an account login or email address.</p>');
  append('<p>The screenshot and account-channel steps above describe the source’s operator channel. This publication has a text-only editorial form with no attachment facility.</p>');append(form);
 }
 if(key==='harayabet_ddc81b1225922f'){
  replace('about the Haraya Bet gaming platform','about gaming topics described in the archived 70game pages');
  replace('does not ask you for personal data','does not require personal data for reading, although optional editorial names and messages are stored privately');
  paragraph('The technical information found', '<p>The source about page says its game cards use studio-published figures and that account and payment explanations avoid promising amounts or processing times. This publication works from the captured source pages; separately identified studio excerpts are used where available. An archived card’s number or release date is not automatically a directly verified studio fact.</p>');
  paragraph('One practical rule applies throughout', '<p>The source suggests checking the account display when a guide differs from it. Neither an archived guide nor the appearance of an account screen guarantees authenticity or current accuracy. Read the relevant provider’s current rules through a reliably identified channel; this publication is not a live feed or account-verification service.</p>');
  paragraph('The content on this site is intended', '<p>This publication is intended for adult readers. The original page’s eighteen-and-over rule belongs to its Brazilian context; it does not establish eligibility to gamble in the Philippines. Descriptions of games and odds do not promise predictable results.</p>');
  paragraph('If you or someone you know', '<p>The source links to responsible-play information and mentions Brazil’s CVV. This publication’s <a href="/policies/safer-play-and-informed-reading">safer-play guide</a> retains that context without inventing a Philippine hotline, opening hours or free-service promise.</p>');append(form);
 }
 if(key==='harayabet_fa0068e38cf957'){
  draft.bodyHtml='<h2>Reading the Archived Sportsbook Page</h2><p>This guide follows the <a href="'+input.sourceUrl+'">complete original 70game sportsbook page</a>. Its interface descriptions and timing claims are archived source statements.</p>'+draft.bodyHtml;
  replace('In an accumulator (called a "múltipla" on the original Portuguese page), every selection in the ticket must come through for the bet to pay out. If even one leg fails, the entire accumulator loses.','For the simple accumulator described by the source, every settled selection must win; one losing leg loses that ticket. Void selections, partial settlements and other special cases depend on the particular market rules rather than this simplified example.');
  replace('<strong>Lowering a limit</strong> takes effect immediately.','The archived source says <strong>lowering a limit</strong> takes effect immediately.');
  replace('<strong>Raising a limit</strong> usually takes time to activate,','The source says <strong>raising a limit</strong> may take time to activate,');
  append('<p>Reciprocal decimal odds express an implied probability, not an independently measured chance. A quoted return includes the stake where the market uses gross decimal returns; profit is that return minus the stake. Cash-out, where offered, is a conditional early settlement and need not return the full stake. Internal registration and support links open information articles, not a betting or account service.</p>');
 }
 if(key==='himigbet_02bbd4dfbeadbb'){
  replace('they do not reflect Philippine law or any local regulatory requirement.','they are not adopted here as this publication’s governing terms or as a statement of Philippine requirements. No territorial applicability ruling is made.');
  paragraph('Text and images on this site may be quoted', '<p>The source terms discuss short quotations with attribution and prohibit misleading imitation. That archived clause is source context, not a licence from this publication for every third-party image, logo or text. Commercial names identify the subjects discussed and do not establish endorsement or permission to reuse their artwork.</p>');
  replace('Umami for anonymous visit statistics','Umami for visit statistics');
  append('<p>The source terms also contain content disclaimers and a continued-use acceptance statement. These are the source’s own terms, not a conclusion about their enforceability or an adoption of them here. The source’s adult-age wording does not establish Philippine gaming eligibility.</p>');append(form);
 }
 if(key==='himigbet_23f4b789500390'){
  replace('helps the support team resolve your issue faster and reduces the chance of back-and-forth delays.','can make the sequence easier to understand; it does not ensure a faster response or resolution.');
  replace('These are Brazilian bodies and do not apply to readers in other countries. Readers outside Brazil should identify the equivalent consumer protection body in their own jurisdiction.','These names remain in the source’s Brazilian context. They have not been replaced with an assumed equivalent authority, and no complaint jurisdiction or acceptance is established here.');
  replace('The principle of reporting promptly applies broadly, but PIX itself is specific to Brazil.','This is the source’s advice about a Brazilian PIX incident, not a universal reporting deadline or a recovery guarantee.');
  append('<p>Source receipts and screenshots belong in the operator’s appropriate verified channel. This publication’s editorial form accepts no attachments and cannot verify transactions or forward an operator complaint.</p>');append(form);
 }
 if(key==='himigbet_dc1574656051ba'){
  replace('gives an editor everything needed to verify and fix the text.','helps an editor locate the disputed wording; verification and a correction are not guaranteed.');
  replace('National ID numbers or tax identifiers (such as a Brazilian CPF)','Identity numbers or tax identifiers; CPF is Brazil’s personal tax-registration number');
  replace('Your message text is stored privately for editorial review','Your submitted name and message are stored privately for editorial review');
  append('<p>There is no reply thread or guaranteed answer. The roughly six-hour form-security cookie is not a retention period for stored names or messages.</p>');
 }
 if(key==='himigbet_fa0068e38cf957'){
  replace('Availability depends on the specific operator\'s licensing and market focus.','The source’s category list is not verification of a licence, local availability or the current catalogue.');
  replace('The remaining 4 units represent the house edge.','The four-unit difference illustrates the theoretical house edge, not realised operator profit on a particular 100 units or a refund owed to a reader.');
  paragraph('Volatility describes how large', '<p>Volatility describes variation in game returns. A broad low/high label alone does not specify an exact hit frequency or how long a balance will last.</p>');
  replace('Payouts occur more frequently but in smaller amounts. This style suits players who prefer steady, extended sessions.','A lower-variation description, not a promise of frequent wins, small losses or steady extended sessions.');
  replace('Payouts happen less often, but when they do occur, the amounts can be substantially larger. This style involves more risk per session.','A higher-variation description that can include more uneven outcomes; the label alone does not provide a measured hit rate or session-loss forecast.');
  replace('Avoid using autoplay without setting a loss limit or session cap.','The source warns against leaving autoplay unrestricted; it does not document particular loss-limit fields for every title or platform.');
  replace('Each spin or round is independent of previous results.','A losing streak does not make a win due. This should not be read as saying every feature state is independent: a game may retain symbols, counters or bonus conditions under its rules.');
  append('<p>The thirty-minute break is the source’s suggested checkpoint, not a proven safe duration or a guarantee of spending control. These internal links are reference guides, not evidence that the operator’s services are currently available.</p>');
 }
 if(key==='hirangbet_02bbd4dfbeadbb'){
  const p=Object.values(require('../src/generated/region-portals.json')).find(p=>p.id===input.siteId);if(p.entries.length!==19)replace('nineteen published pages','a catalogue of published pages');
  replace('the details come from publicly available material published by the relevant provider.','the article draws on archived source pages, with separately identified studio excerpts where available; not every source-card detail is directly verified provider material.');
  replace('They do not apply to Hirang Bet, and nothing on this site should be read as adopting, endorsing, or replicating those conditions.','They are not adopted as Hirang Bet’s own service terms; this does not decide the legal applicability of any particular clause.');
  replace('the source site\'s own policies and provider relationships','the source site’s policies and cited provider names, not evidence of contractual relationships');
  replace('Messages are stored privately for administrators','Submitted names and messages are stored privately for administrators');
 }
 if(key==='hirangbet_98d957036cca36'){
  replace('it is not a payment method available in the Philippines.','it has not been replaced with a Philippine payment method here, and this description establishes no local availability or account eligibility.');append(form);
 }
 if(key==='hirangbet_b82952b97ac953'){
  paragraph('This data is viewed in aggregated form', '<p>The archived source says it uses aggregate access information without trying to identify individual visitors. That source statement is not a promise that all of this publication’s technical access records are anonymous. Umami visit statistics and privately stored editorial messages are separate functions.</p>');
  replace('Messages you send are stored privately','Submitted names and messages are stored privately');
  paragraph('The site may use cookies and similar technologies', '<p>The archived source describes cookies and similar technologies for preferences and access measurement. Here the contact form has a security cookie lasting approximately six hours; that is not a deletion schedule for messages or technical records.</p>');
  replace('Note that disabling certain cookies may cause some site features to function differently than expected.','Private or incognito mode mainly changes what the browser retains locally; it does not make requests invisible to a destination server. Browser controls vary, and disabling storage can affect functions.');
  replace('you are subject to that destination\'s terms — not ours.','review that destination’s current notice and terms before submitting information.');
  append('<h2>What the Original Privacy Page Describes</h2><p>The <a href="'+input.sourceUrl+'">archived 7cattle privacy page</a> separates its basic browsing statistics and cookie controls from information supplied to the gaming operator. For account-data questions it directs readers to that operator’s support. These source statements do not mean that this publication stores no personal information: an optional name and message submitted here are stored privately. There is no email or attachment field, public board, reply thread or guaranteed response.</p>');
 }
 if(key==='hiwagabet_846b3460b625ad'){
  draft.bodyHtml='<h2>Reading the Archived Login Page</h2>'+draft.bodyHtml;
  paragraph('The archived page does not describe the recovery workflow', '<p>The archive does not describe a recovery workflow, delivered code, reset link or security question. Those details must not be inferred for AmourPG from the short instruction. It only directs a reader to the recovery option on the operator’s own login screen.</p>');
  append('<p>A matching logo or HTTPS connection alone does not prove who operates a page. Hiwaga Bet’s related login, registration and mobile pages are explanatory articles, not operator sign-in, account creation or application distribution.</p>');
 }
 if(key==='hiwagabet_b82952b97ac953'){
  replace('Because no account is needed here, there is no personal profile stored on this website.','Reading requires no account; this does not mean all stored information is non-personal, because an optional name and editorial message can be submitted.');
  replace('Messages are stored privately for administrators','Submitted names and messages are stored privately for administrators');
  replace('Umami collects aggregate, anonymous visit data — such as page views and referring sources — without building individual user profiles.','Umami is used for readership statistics such as page views and referring sources. This is not a promise that every technical record is anonymous or that submitted editorial messages are not stored.');
  append('<h2>Source Access Rights and Policy Changes</h2><p>The archived source says a person can ask what data is processed and seek correction. It limits its information-site discussion to technical records because that site had no registration, while AmourPG account data is requested through the platform’s support. It names Brazil’s ANPD as the LGPD supervisory authority and says its policy changes when site operation changes. These are the archived source’s descriptions, not a legal applicability decision or a guarantee of present compliance.</p>');
 }
 if(key==='hiwagabet_dc1574656051ba'){
  draft.summary='How to prepare clear editorial feedback, following the short archived AmourPG feedback information page: explain unclear first-deposit wording without including sensitive personal data.';
  replace('presents a simple opinion form from a Brazilian gaming operator.','is a short opinion-information page about AmourPG. This capture does not establish that it contained a working submission form.');
  replace('This is an archived capture of a third-party operator\'s feedback form.','This is an archived third-party feedback information page.');
  replace('Whether you are filling in a form like the one above','Whether you are preparing feedback for an operator’s appropriate channel');
  replace('The source form says this explicitly','The source gives the general instruction to omit personal data, rather than enumerating these examples');
  replace('Messages are stored privately for editorial review.','Submitted names and messages are stored privately for editorial review.');
 }
 if(key==='hiwagabet_ec0c20057cc1eb'){
  draft.bodyHtml='<h2>Reading the Archived FAQ</h2>'+draft.bodyHtml;
  replace('<h2>Deposit Questions</h2>','<h2>Topic Shortcuts in the Source</h2><p>The source’s three shortcuts lead to deposit, withdrawal and game questions. The same three subjects are explained below; these are archived answers, not this publication’s cashier functions.</p><h2>Deposit Questions</h2>');
  replace('This suggests that wagering requirements are tied to bonus conditions rather than being a universal prerequisite for every withdrawal.','This does not establish that only bonuses can carry wagering conditions: the answer still refers to the applicable cashier rules.');
  replace('This is general guidance rather than a platform-specific rule, and it reflects a common principle of bankroll management.','This is the source’s broad budget suggestion, not a safe wager amount or a guarantee against loss.');
  replace('the games available on the platform','the games discussed by this publication');
 }
 if(key==='hiyasslots_98d957036cca36'){
  draft.summary=draft.summary.replace('with practical tips for faster resolution.','with source-based preparation and account-safety tips.');
  replace('Legitimate platforms do not require additional payments to process withdrawals that are already approved.','The warning is specifically about a request to send PIX through a suspicious channel to release a withdrawal; it is not verification of every operator’s fees.');
  replace('such as identity documents and payment details','such as CPF (Brazil’s personal tax-registration number) and a PIX key');
  replace('For readers in the Philippines, personal data concerns should be raised with the platform\'s support channel or with the relevant local data privacy authority.','The Brazilian ANPD reference has not been replaced with an assumed Philippine authority, and no complaint jurisdiction is decided here.');
  replace('These steps help support teams locate your account and understand the issue without unnecessary back-and-forth.','These details can make a report clearer; response speed, account access and resolution are not guaranteed.');append(form);
 }
 if(key==='hiyasslots_ab2b99c67823e4'){
  replace('each round is drawn separately.','the source describes separate random rounds. This does not mean every retained symbol, counter or bonus state in every game is independent.');
  replace('Chasing losses almost always leads to greater financial pressure rather than recovery.','Chasing losses can increase the amount exposed to further loss; it is not a reliable recovery method.');
  paragraph('The source page lists support resources', '<p>The archive names Brazil’s CVV, its chat, and SUS follow-up through Psychosocial Care Centres (CAPS). Those names remain historical Brazilian source context; this article supplies no unverified phone number, free-service promise, operating hours or assumed Philippine replacement.</p>');
  replace('Seeking help early prevents problems from escalating.','This does not guarantee a particular service, response or outcome.');
 }
 if(key==='hiyasslots_b82952b97ac953'){
  replace('<h2>Cookies, Data Sharing and Security Claims</h2>','<h2>Cookies and Browser Controls in the Source</h2>');
  replace('Regarding data sharing, the page claims','</p><h2>Necessary Sharing and the Source FAQ</h2><p>Regarding data sharing, the page claims');
  replace('It also states that data is never sold and is only transmitted where required by law.','Its FAQ separately says data is not sold and transmission is limited to legally provided cases. Read alongside the necessary-vendor clause, this is not a statement that no service provider receives data.');
  replace('<p>On security,','<h2>Security Claims in the Source</h2><p>On security,');
  replace('<h2>Minimum Age and Processing Purposes</h2>','<h2>The Source’s Minimum-Age Rule</h2>');
  replace('It describes three purposes for recording access data:','</p><h2>Why Access Records Are Kept</h2><p>The source describes three purposes for recording access data:');
  replace('deletion of data processed without consent','deletion of data processed unnecessarily');
  replace('because no account registration exists on the privacy page itself','because its information site has no gaming registration; the separate operator holds the gaming account');append(form);
 }
 if(key==='hiyasslots_dc1574656051ba'){
  draft.bodyHtml='<h2>Reading the Archived Feedback Page</h2><p>This guide follows the <a href="'+input.sourceUrl+'">complete 55sim feedback information page</a>.</p>'+draft.bodyHtml;
  replace('because they allow the team to reproduce the issue.','because they can help investigate the circumstances; reproduction is not guaranteed.');
  replace('act on it quickly.','understand its subject without guessing; action or response speed is not guaranteed.');
  replace('still gives the team everything they need to address the issue.','can help identify the issue without unnecessary exposure; it does not ensure a correction or resolution.');
  replace('This does not mean your feedback goes unread — it is assessed as part of a broader review process.','That is the source’s description of grouped assessment, not a guarantee that this publication reads or acts on every submission.');
  append('<p>The source’s screenshot step is for the operator’s suitable channel, not this publication’s attachment-free form. Its registration and FAQ links open explanatory articles here.</p>');append(form);
 }
 if(key==='hiyasslots_ddc81b1225922f'){
  draft.bodyHtml='<h2>Reading the Original About Page</h2><p>The <a href="'+input.sourceUrl+'">archived 55sim about page</a> introduces a Brazilian information guide. Its editorial claims are distinguished below from this publication’s own work.</p>'+draft.bodyHtml;
  replace('Game information is checked against the studio\'s own published source material.','The original says game information is checked against studio material; this publication uses complete archived captures and separately identified studio excerpts where available.');
  paragraph('Each game card uses only', '<p>The original about page says its cards use studio-published RTP, volatility, maximum prize and release date. That is the source’s editorial claim; an archived figure is not automatically directly verified by this publication. We do not invent player tests, reviews or star ratings. Changes require review rather than an assumed automatic update whenever a provider changes a rule.</p>');
  replace('Betting is prohibited for anyone under 18 years of age.','The source’s eighteen-and-over restriction belongs to its Brazilian context and does not establish Philippine gaming eligibility.');
  paragraph('Free emotional support is available', '<p>The archived source mentions Brazil’s CVV; no Philippine hotline, free-service promise or hours have been substituted here. The linked responsible-play article provides the source’s warning signs and limits context.</p>');
 }
 if(key==='hiyasslots_ec0c20057cc1eb'){
  replace('<p>Topics are presented in collapsible sections.','<h2>Quick Tip for Reading the Source</h2><p>In the archived source, topics are presented in collapsible sections.');
  replace('<h2>Account and Sign-Up</h2>','<h2>Source Topic Shortcuts</h2><p>The four shortcuts point to account and registration, app and login, campaigns, and limits and pauses. They describe the original navigation, not account controls on this publication.</p><h2>Account and Sign-Up</h2>');
  replace('only one account per person is allowed.','one account per CPF is allowed. CPF is Brazil’s personal tax-registration number, not a Philippine identity document.');
  replace('warnings are expected for apps downloaded outside official stores, and advises allowing the browser temporarily and undoing the setting afterward.','an Android warning is normal for a site download and discusses a temporary browser permission. That source statement does not verify the file or make a warning safe to ignore. A familiar name, logo or HTTPS connection does not prove APK authenticity.');
  replace('Confidential help is available through Philippine hotlines such as the National Mental Health Crisis Line. Local health services can also assist. Talking to someone close to you makes a difference.','The source names Brazil’s CVV and CAPS and suggests speaking with someone close. These are archived Brazilian references, not a verified Philippine hotline or a promise of current availability, cost or confidentiality.');
  replace('Lowering limits takes effect immediately; loosening them may take time.','The archived source says lowering limits takes effect immediately and loosening them may take time; this is not verified current interface behaviour.');
 }
 if(key==='liwaywaybet_23f4b789500390'){
  draft.bodyHtml='<h2>Reading the Archived Support Page</h2>'+draft.bodyHtml;
  replace('A well-prepared ticket gets resolved faster.','A well-prepared ticket makes the reported sequence clearer; it does not guarantee faster resolution.');
  replace('readers in other jurisdictions should identify the equivalent local consumer protection agency.','that archived reference has not been replaced with an assumed equivalent local agency, and no complaint jurisdiction or acceptance is decided here.');
  replace('then contact the relevant consumer protection agency.','then consider the Procon route named by the source in its Brazilian context; an outcome is not guaranteed.');
  append('<p>The source’s screenshots and receipts belong in an appropriate operator channel; this publication’s editorial form cannot accept attachments, verify a payment or forward a ticket. Its support articles are informational rather than live operator chat.</p>');
 }
 if(key==='liwaywaybet_a906b81eea6321'){
  draft.title='Understanding the Archived 444tiger Offer Conditions · Liwayway Bet';
  draft.bodyHtml='<h2>Reading the Original Offer-Conditions Page</h2><p>This guide follows the <a href="'+input.sourceUrl+'">archived 444tiger bonus page</a>. Liwayway Bet is an information publisher, not the provider of these promotions or a gaming account service.</p>'+draft.bodyHtml;
  replace('Most operators provide a bonus dashboard where you can track your progress.','The source describes checking progress in its bonus dashboard; this is not evidence of a current dashboard on every operator.');
  replace('<tr><td>20 units</td><td>25x</td><td>500 units</td></tr><tr><td>50 units</td><td>30x</td><td>1,500 units</td></tr>','<tr><td>R$20 example bonus</td><td>25x</td><td>R$500 in qualifying wagers</td></tr>');
  replace('such as an early cash-out or withdrawing before the requirement is met.','such as a withdrawal before the requirement is met; this is not necessarily a sports-bet cash-out rule.');
  replace('you will have proof of the rules that applied at that time.','you will have a record of what the screen displayed, which alone does not establish every applicable condition or guarantee a dispute outcome.');
  replace('If it stops being fun, seek help from available mental health and gambling support hotlines in the Philippines.','The archived page names Brazil’s CVV; this guide does not substitute an unverified Philippine hotline or present gambling as a local eligibility claim.');
  replace('A 20-unit bonus with a 25x requirement means 500 units in total bets before the bonus converts.','The source’s example is R$20 × 25 = R$500 in wagering; it is arithmetic, not a current offer or a claim that R$500 must be deposited.');
  append('<p>Read the offer’s stated calculation base: a multiplier can apply to the bonus, the deposit or another defined amount. Contribution percentages affect which wagers count. Completing a volume requirement does not guarantee that money remains to withdraw, and it does not promise automatic conversion independently of the other conditions.</p>');
 }
 if(!draft.bodyHtml.includes(input.sourceUrl))append('<p>Original context: <a href="'+input.sourceUrl+'">complete archived source page</a>.</p>');
 draft.claims=[];
};
