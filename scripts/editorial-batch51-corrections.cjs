// Root read all16 full archived captures and English draft bodies/metadata.
module.exports=({input,draft})=>{
 const{load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
 const replace=(a,b)=>{if(!draft.bodyHtml.includes(a))throw Error('Frozen wording changed: '+input.id+' '+a.slice(0,90));draft.bodyHtml=draft.bodyHtml.replace(a,b)};
 const paragraph=(needle,html)=>{const $=load(draft.bodyHtml),p=$('p').filter((_,e)=>$(e).text().includes(needle));if(p.length!==1)throw Error('Ambiguous paragraph '+input.id+' '+needle);p.replaceWith(html);draft.bodyHtml=$('body').html()};
 const append=s=>{draft.bodyHtml+='\n'+s};
 const intro=h=>{draft.bodyHtml='<h2>'+h+'</h2>'+draft.bodyHtml};
 const form='<h2>Private Editorial Messages</h2><p>The <a href="/contact">editorial form</a> accepts an optional name up to 80 characters and a message of 5–4,000 characters. Submitted names and messages are stored privately for administrators. Message text is excluded from Umami events. There is no email field, attachment, public board, reply thread or guaranteed answer. The approximately six-hour form-security cookie is not a message-retention schedule. Do not submit passwords, codes, documents or payment details. Messages here are not forwarded to an operator.</p>';
 const key=input.id.replace('region_art_','');
 if(key==='silakbobet_23f4b789500390'){
  replace('This simple step can save time, reduce frustration, and help the support team resolve your concern faster.','Preparing the sequence can make the report easier to understand; a faster response or resolution is not guaranteed.');
  replace('the support team can look it up using your account information and transaction reference.','the source does not document what records support can access or guarantee that a transaction will be located.');
  paragraph('Taking a few minutes to organise', '<p>The four source preparation items and three categories to withhold are a reporting checklist, not a guaranteed support outcome. Source receipts and screenshots belong in an appropriate operator channel. Silakbo Bet is an information publisher and its private editorial form accepts text only, without forwarding operator cases.</p>');
 }
 if(key==='silakbobet_846b3460b625ad'){
  intro('Reading the Archived Login Checklist');
  replace('This is one of the most frequent reasons a correct password is rejected, and a quick glance at the keyboard indicator can prevent an unnecessary failed attempt.','The source names this check without measuring how often it explains failed logins. Keyboard indicators and input behaviour differ by device.');
  replace('address the most common avoidable causes of login trouble.','cover the checks named by the source, without a measured ranking of login problems.');
  replace('A typo in the username field is a leading cause of failed logins.','The source suggests checking the identifier; it does not rank causes of failed logins.');
  replace('resetting through the provider\'s recovery flow is faster than repeated guessing. A code or link is typically sent to the registered email or phone.','use the recovery option identified by the provider. The short capture does not specify a delivery channel, validation steps or completion time.');
  replace('Continuing to retry immediately can extend the lockout period.','The source asks the reader to wait but does not describe a particular lockout-extension mechanism.');
  replace('These checks help ensure that recovery options remain functional and that your account settings match your current situation.','These are the source’s suggested checks, not a guarantee that recovery will work. A remembered or bookmarked address can still be wrong; compare the full hostname with a reliable reference before entering credentials.');
 }
 if(key==='silakbobet_a906b81eea6321'){
  replace('four sections: reading the terms, performing a calculation, and making a decision.','an introduction and three content sections: reading the terms, performing a calculation, and making a decision.');
  replace('before the bonus converts to withdrawable funds.','as an illustrative qualifying wagering target. Completion alone does not guarantee conversion or money remaining to withdraw.');
  append('<p>The source’s R$30 × 35 = R$1,050 is turnover arithmetic, not an additional deposit or a promised loss. Check the defined base and eligible-game contributions, alongside every other condition. The source’s suggestion to decline an unclear bonus is not proof that an account or paid play is available locally, and fitting the volume into a limit does not make an offer safe or profitable.</p>');
 }
 if(key==='silakbobet_b82952b97ac953'){
  paragraph('Because there is no registration system', '<p>Reading requires no gaming registration or payment. That does not prove that every access record is unidentifiable: optional editorial names and messages are stored privately, separately from visit statistics.</p>');
  replace('Retention of such data follows the minimum necessary period for investigating failures and abuses.','The archived source describes minimum-needed retention for investigating failures and abuse; it supplies no fixed period and is not this publication’s retention schedule.');
  paragraph('We do not sell or pass on visitor data', '<p>The source claims no commercial data sale/sharing and no social-media tracking buttons. These are archived statements, not a new exhaustive promise about this publication’s technical infrastructure.</p>');
  replace('Submitted messages are stored privately','Submitted names and messages are stored privately');
  replace('does not require registration on its privacy page','has no gaming registration on its information site');
  replace('data held on the privacy page (minimal technical logs)','technical access data held by the information site');
  replace('CPF and PIX retain their Brazilian meanings and are not applicable to Philippine readers or services.','CPF is Brazil’s personal tax-registration number and PIX its instant-payment system; neither has been replaced with a Philippine counterpart. No territorial applicability ruling is made.');
  append('<h2>Further Source Rights and Technical-Service Statements</h2><p>The source cites legitimate interest under LGPD for finding faults and automated attacks, describes technical data passing through overseas Cloudflare servers under its stated legal conditions, and says authority disclosure requires a formal request. It describes the right to confirm processing and access records, directing gaming-account CPF, PIX-key and history requests to 255bet. It also says the notice changes with technical operation. These are source claims, not verified current compliance or a claim that an HTTPS page stores no personal information.</p>');
 }
 if(key==='silakbobet_dc1574656051ba'){
  replace("This is an archived description of the source site's own feedback mechanism, not a service operated by Silakbo Bet.",'The invitation belongs to the archived source. The capture does not establish a working source form and does not describe Silakbo Bet’s own editorial service.');
  replace('messages are stored privately for editorial review.','submitted names and messages are stored privately for editorial review.');
  append('<p>The editorial form accepts no attachments. Message text is excluded from Umami events, rather than being unstored; the form-security cookie is not a message-retention period.</p>');
 }
 if(key==='silakbobet_ddc81b1225922f'){
  replace('technical sheets for slot games sourced from the game studios themselves.','game sheets derived from archived captures, with separately identified studio excerpts where available.');
  paragraph('Every game-related page on this site draws', '<p>The source about page says it uses manufacturer sheets for RTP and rules. That statement is the source’s editorial claim, not proof that every translated archived figure is directly verified studio information. This publication does not invent values, player tests or testimonials.</p>');
  paragraph('One important note: if you ever notice', '<p>The source advises checking the account display if it differs from a guide. Neither the look of that screen nor a saved link guarantees authenticity or current accuracy. Read the relevant provider’s rules through a reliably identified channel; these articles are not a live account feed.</p>');
  append('<p>The original addresses Brazilian adults aged eighteen and over and mentions Brazil’s CVV. This publication is for adult readers; the source age rule does not establish Philippine gaming eligibility. No unverified phone number, hours, cost or local replacement hotline is supplied.</p>');
 }
 if(key==='silakbobet_ec0c20057cc1eb'){
  replace('<h2>Account Questions</h2>','<h2>Source Topic Shortcuts</h2><p>The original’s three shortcuts lead to account, PIX and game questions. The sections below preserve all seven question-and-answer topics; these are archived operator statements.</p><h2>Account Questions</h2>');
  replace('The CPF is a Brazilian taxpayer identification number and does not apply to readers outside Brazil.','CPF is Brazil’s personal tax-registration number; it has not been replaced with a Philippine ID and does not itself establish local eligibility.');
  replace('Readers who need to manage account details should expect to provide documentation before any changes are made.','The capture does not specify documents or a universal verification workflow for every change.');
  replace('<strong>Deposit options.</strong>','<strong>Is a boleto deposit available?</strong> A boleto is a Brazilian payment-slip method; the source does not confirm that option.');
  replace('PIX is Brazil\'s instant payment system operated by the central bank and is not available to readers in the Philippines or other countries.','PIX is Brazil’s instant-payment system. This guide retains that Brazilian context without a blanket claim about who can access it or substituting a Philippine payment method.');
 }
 if(key==='visayasslots_23f4b789500390'){
  intro('Reading the Archived Support Page');
  replace('can save hours of frustration.','can make it easier to direct a report, without guaranteeing a response time or resolution.');
  replace('These are Brazilian consumer protection bodies and do not apply to readers in other countries. If you are outside Brazil, identify the equivalent consumer protection or gambling regulatory body in your own jurisdiction.','Those Brazilian references have not been replaced with an assumed local equivalent. This guide does not determine jurisdiction, complaint acceptance or outcome.');
  append('<p>The Portuguese-support answer is an archived claim, not verified current service availability. Visayas Slots is an information publisher: its internal support routes are articles, not operator chat. Receipts and screenshots belong in the appropriate operator channel, while its editorial form is text-only and does not forward cases.</p>');
 }
 if(key==='visayasslots_846b3460b625ad'){
  replace('matches the address you normally use.','matches an independently reliable reference; a normally used or bookmarked address can still be wrong.');
  replace('Request the code again and check your spam or junk folder','The source says request it again and check spam; a spam folder concerns email, not an SMS inbox, and the table does not specify the code channel');
  replace('<h2>Logout Practices and Compromised Accounts</h2>','<h2>Logout Practices</h2>');
  replace('<p>If you suspect your account','<h2>Suspected Account Compromise</h2><p>If you suspect your account');
  replace('This practical distinction helps balance security with convenience.','This is the source’s advice, not a guarantee that a locked personal phone or remembered session is secure.');
  append('<p>Visayas Slots publishes reference articles and provides no gaming login or password-recovery service. A matching logo, address habit or HTTPS connection alone does not prove who operates a site.</p>');
 }
 if(key==='visayasslots_98d957036cca36'){
  replace('not through any messaging channel.','not through an operator messaging channel. Its private editorial form concerns the publication’s content and is described separately below.');
  replace('No legitimate support team asks for money to help you.','This is the source’s warning about suspicious messages, not verification of every operator’s fee policy.');
  replace('clarity speeds up resolution.','clarity can make the issue easier to understand, without guaranteeing faster resolution.');
  paragraph('If you believe your data privacy rights', '<p>The original mentions Brazil’s LGPD and ANPD for complaints about data rights. Those source references remain Brazilian context; this article does not identify an assumed local authority or decide which agency will accept a particular complaint.</p>');
  append('<p>The source’s screenshots and banking-token warnings concern operator support. This publication’s form accepts no attachments and does not verify transactions.</p>');append(form);
 }
 if(key==='visayasslots_9b296c7ddf9ce3'){
  replace('<h2>Deposit and Withdrawal Steps as Described by the Source</h2>','<h2>Five Deposit Steps in the Source</h2>');
  replace('Pay the generated code through your banking app.','Open the generated payment code in your banking app.');
  replace('Confirm the receiving account details before finalising.','Check the recipient before confirming payment; do not postpone that check until money has been sent.');
  replace('<p>Withdrawals follow a four-step path','<h2>Four Withdrawal Steps in the Source</h2><p>Withdrawals follow a four-step path');
  replace('Brazilian taxpayer registration number','Brazil’s personal tax-registration number');
  replace('Wait for the platform\'s analysis and approval.','Wait for the platform’s review; approval is not guaranteed.');
  replace('<p>The source states that deposits','<h2>Timing in the Archived Source</h2><p>The source states that deposits');
  replace('A legitimate operator does not ask you to pay extra to withdraw your own money or contact unofficial support profiles.','The source flags charges outside the stated rules and unofficial profiles; it does not verify every fee or guarantee that an in-account payment route is authentic.');
 }
 if(key==='visayasslots_a906b81eea6321'){
  replace('before any withdrawal is allowed.','toward the bonus-related withdrawal conditions; the capture does not establish one rule for every non-bonus balance.');
  replace('before the bonus balance converts to withdrawable funds.','as qualifying turnover under that offer’s stated base; it does not guarantee automatic conversion or money remaining.');
  replace('₱30','R$30');replace('₱750','R$750');
  replace('you would need to place ₱750 in total bets within 14 days before the bonus becomes withdrawable.','the source’s R$30 × 25 = R$750 describes qualifying wagers within the illustrative 14 days, not an additional deposit or guaranteed withdrawal.');
  replace('If the deadline passes without the rollover being met, the bonus balance and any winnings tied to it are typically forfeited.','The source asks readers to check the actual deadline consequences; it does not specify a universal forfeiture rule.');
  replace('deposit + bonus × multiplier','(deposit + bonus) × multiplier');
  replace('Reading these details before accepting prevents surprises later.','Reading these details helps compare the conditions but does not guarantee a favourable outcome.');
  paragraph('Generally, yes — most operators allow', '<p>The source says cancellation is generally possible but bonus credit is usually lost. It does not define a universal treatment of winnings, deposits or a comparison with waiting for expiry. Read the actual offer’s balance rules before deciding.</p>');
  replace('The bonus and associated winnings are typically forfeited when the deadline passes. Your real-money balance (deposits and non-bonus winnings) is usually unaffected, but confirm this in the specific terms.','The source does not give one universal answer. Check which balances and winnings the specific terms affect; do not assume deposited funds are unaffected or that cancellation costs more than expiry.');
  append('<p>The table preserves the source’s Brazilian-real teaching example, not a local or current promotion. Only eligible wagers count at their stated contribution rate. Fitting a wagering target into a limit is not sufficient to make an offer safe or profitable, and completing it does not guarantee a remaining withdrawable balance.</p>');
 }
 if(key==='visayasslots_ab2b99c67823e4'){
  paragraph('Understanding this distinction is the first step', '<p>Theoretical RTP describes a long-run return model, not a forecast for a personal session. Volatility describes variation rather than the same percentage or an exact hit rate. A broad label does not specify when a feature will appear.</p>');
  replace('It carries no information about past or upcoming outcomes.','A trigger rule is not a promise of an imminent prize. Retained counters or symbols may affect feature conditions under a game’s rules, so it is also inaccurate to say every state is independent.');
  paragraph('Another version of this misreading involves', '<p>Volatility is not an exact frequency schedule or a guarantee that switching games recovers losses. The source’s emphasis is on limits and warning signs, rather than predicting the next result.</p>');
  append('<h2>Source Limits, Other Activities and Help References</h2><p>The <a href="'+input.sourceUrl+'">archived 888cpf responsible-play page</a> recommends a monthly ceiling rather than a spending target, keeping other leisure activities, and recording dates and amounts. It describes lowering a limit as usually immediate and increases as potentially delayed, with phone-site blockers as a supplement. These are archived claims, not verified current controls or a guarantee against loss.</p><p>The source names Brazil’s CVV and chat, a basic health-unit route to specialist help, and mutual-aid groups. These remain source context without an unverified number, hours, cost or assumed Philippine replacement. The warning-sign discussion is not a diagnosis or a promised treatment result.</p>');
 }
 if(key==='visayasslots_b82952b97ac953'){
  paragraph('Because no account system exists here', '<p>This publication has no gaming-account, document-upload or payment fields. That does not prove every submitted text contains no personal information: optional editorial names and messages are stored privately. Do not enter credentials, documents or payment details.</p>');
  replace('the text is stored privately for editorial review.','the submitted name and text are stored privately for editorial review.');
  replace('its provisions do not automatically extend to Philippine jurisdiction.','this article makes no territorial applicability decision.');
  append('<h2>Further Source Rights and Processing Details</h2><p>The source advises a unique password, keeping verification codes private and reviewing app permissions. It describes LGPD access, correction and, in certain cases, deletion requests through 888cpf. It also claims technical records are not used for automated decisions and are deleted after the necessary period, without specifying a fixed duration.</p><p>Beyond its Cloudflare service description, it refers to overseas processing with LGPD safeguards and legally required or authority-ordered disclosure. Its no-login/no-stored-password statement belongs to the archived information site, not proof that all technical records or editorial submissions are anonymous. It says the policy changes when site operation changes. Those statements are not verified current practices or this publication’s message-retention schedule.</p>');
 }
 if(key==='visayasslots_dc1574656051ba'){
  intro('Reading the Archived Feedback Instructions');
  replace('means your feedback can be acted on quickly.','can make the passage easier to locate, without guaranteeing a correction or response time.');
  replace('limits of its feedback form','limits of its feedback information page; the capture does not establish a working source form');
  replace('a Brazilian tax identification number','Brazil’s personal tax-registration number');append(form);
 }
 if(key==='visayasslots_fa0068e38cf957'){
  intro('Reading the Archived Sports-Odds Guide');
  replace('which is why no one wins consistently by betting alone.','rather than guaranteeing a realised profit for the bookmaker or a predictable result for the reader.');
  replace('<p>Before placing any wager,','<h2>Potential Profit and Loss</h2><p>Before placing any wager,');
  replace('four events each with a 60% chance of being correct will all come together only about 13% of the time (0.6 × 0.6 × 0.6 × 0.6 ≈ 0.13).','four hypothetical independent events, each assigned a 60% chance, give 0.6 × 0.6 × 0.6 × 0.6 = 0.1296, about 13%, for all four. Independence is an assumption; correlated events need a different calculation, and these figures are not verified market probabilities.');
  append('<p>The two source examples are in Brazilian reais: R$10 at 1.80 gives R$18 gross and R$8 profit if won; R$20 at 2.50 gives R$50 gross and R$30 profit. A simple losing bet loses its stake. These examples assume straightforward win/loss settlement under the market’s rules. Source advice to use small stakes is not a safe-amount guarantee, and optional cash-out need not return the full stake. This publisher provides no betting or account service.</p>');
 }
 if(!draft.bodyHtml.includes(input.sourceUrl))append('<p>Original context: <a href="'+input.sourceUrl+'">complete archived source page</a>.</p>');
 draft.claims=[];
};
