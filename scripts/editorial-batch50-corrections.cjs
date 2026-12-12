// All24 full sources and English bodies/metadata read by root; no invented operator functions.
module.exports=({input,draft})=>{
 const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
 const replace=(a,b)=>{if(!draft.bodyHtml.includes(a))throw Error('Frozen wording changed: '+input.id+' '+a.slice(0,85));draft.bodyHtml=draft.bodyHtml.replace(a,b)};
 const paragraph=(needle,html)=>{const $=load(draft.bodyHtml),p=$('p').filter((_,e)=>$(e).text().includes(needle));if(p.length!==1)throw Error('Ambiguous paragraph '+input.id+' '+needle);p.replaceWith(html);draft.bodyHtml=$('body').html()};
 const append=s=>{draft.bodyHtml+='\n'+s};
 const form='<h2>Private Editorial Messages</h2><p>The <a href="/contact">editorial form</a> accepts an optional name up to 80 characters and a message of 5–4,000 characters. Submitted names and messages are stored privately for administrators. Message text is excluded from Umami events. There is no email field, attachment, public board, reply thread or guaranteed answer. The approximately six-hour form-security cookie is not a message-retention schedule. Do not submit passwords, verification codes, documents or payment details. Operator requests are not forwarded by this form.</p>';
 const intro=heading=>{draft.bodyHtml='<h2>'+heading+'</h2>'+draft.bodyHtml};
 const key=input.id.replace('region_art_','');
 if(key==='liwaywaybet_b82952b97ac953'){
  replace('These records exist solely for delivering content and understanding general usage.','These technical records are distinct from optional editorial names and messages; no exhaustive purpose or retention guarantee is made here.');
  replace('Messages are stored privately for editorial review','Submitted names and messages are stored privately for editorial review');
  replace('its terms do not apply to readers in the Philippines or to any service offered by this information site.','its terms are not adopted as this publication’s own policy. No territorial applicability ruling is made.');
  append('<h2>The Source’s Four Purpose Rows</h2><table><caption>444tiger archived purpose table</caption><thead><tr><th>Use</th><th>Information named</th></tr></thead><tbody><tr><td>Registration</td><td>Personal details</td></tr><tr><td>KYC</td><td>Document images</td></tr><tr><td>Cashier</td><td>Transactions</td></tr><tr><td>Security</td><td>Technical data</td></tr></tbody></table><p>The source also names age-confirmation obligations and support requests. It separates information supplied during registration and transactions from automatically recorded access information. CPF means Brazil’s personal tax-registration number.</p><h2>Source Rights, Security and Cookie Questions</h2><p>The archived notice advises a unique strong password, two-step verification and care with suspicious links. It distinguishes its information site’s access records from the gaming account held by 444tiger. It points to ANPD explanations of rights and describes changes taking effect through the published version. Its no-account/no-sensitive-data claim is not proof that all technical records are anonymous, and it does not describe this publication’s stored editorial messages.</p><p>Its two FAQ answers state that data is not sold and sharing is legally limited, and distinguish necessary session cookies from measurement data that can be cleared in the browser. Those are archived source statements, not a guarantee of the current operator’s compliance.</p>');
 }
 if(key==='liwaywaybet_ddc81b1225922f'){
  replace('There is no form, login, or balance on this site—these are reference articles only.','The archived source says it had no form, login or balance. This publication has no gaming login or balance, but it does have a private editorial form.');
  replace('Game data comes from the providers\' own sites.','The source says its game data comes from provider sites; here archived captures and separately identified studio excerpts are distinguished.');
  paragraph('Each game sheet uses only', '<p>The original describes cards using studio-published RTP, volatility, maximum prize and release date. That is the source’s editorial claim, not confirmation that every archived number has been directly verified here. Its account and promotion guides describe common procedures without guaranteed amounts, times or conditions, and it reports no ranking or quality seal.</p>');
  replace('The account screen at the provider\'s own site is always the final source for rules, deadlines, and limits.','The source points readers to the account screen for current rules. A screen’s appearance alone does not guarantee authenticity or accuracy; compare the provider’s applicable current terms through a reliably identified channel.');
  replace('gaming is restricted for persons under 18.','the source’s eighteen-and-over rule belongs to its Brazilian context and does not establish Philippine gaming eligibility.');
  replace('All game data and provider terms referenced here originate from the providers\' own published sources.','The original’s sourcing claim is attributed rather than treated as proof of direct verification for every translated card.');
  append('<p>The original about page also mentions Brazil’s CVV. No unverified local hotline, phone number, opening hours or free-service promise is substituted here.</p>');append(form);
 }
 if(key==='liwaywaybet_ec0c20057cc1eb'){
  intro('Reading the Archived FAQ');replace('five topic groups','four core question groups plus navigation and help sections');
  replace('the source site\'s search function or its','its');
  replace('<p>Quick-jump links lead','<h2>Source Topic Shortcuts</h2><p>Quick-jump links lead');
  replace('choose a payment method,','choose PIX, the Brazilian payment method,');
  replace('CPF (Brazilian taxpayer identification number)','CPF (Brazil’s personal tax-registration number)');
  replace('including break reminders and voluntary self-exclusion options.','including pauses and voluntary blocking options; the short answer does not document a break-reminder feature.');
  paragraph('For additional help, the archived FAQ', '<p>The source’s help answer names Brazil’s CVV and CAPS. These remain Brazilian source context; this guide provides no unverified number, cost, confidentiality promise or assumed Philippine replacement.</p>');
  append('<h2>Unanswered Questions and Operator Support</h2><p>The source directs unresolved questions to its Portuguese-language support page. Here the <a href="/guides/finding-provider-support">support guide</a> is an information article, not operator chat. Typing or bookmarking an address alone does not prove who operates a page; compare the full hostname with an independently reliable reference before entering credentials.</p>');
 }
 if(key==='luzonslots_02bbd4dfbeadbb'){
  replace('They do not apply to this information website, and we do not verify or guarantee them.','They are not adopted as this publication’s service terms, and this guide does not verify or guarantee them. This is not a legal applicability ruling.');
  append('<h2>The Source’s Five-Item Terms Checklist</h2><p>The archived 888boa page asks readers to check minimum age, permitted account count, required documents, withdrawal timing and suspension conditions, and to retain a copy from registration. If a guide and the operator’s terms differ, the source points to those terms; this is not a guarantee that any account screen is authentic or current.</p><h2>Archived Acceptance, Reuse and Legal Context</h2><p>The source says acceptance occurs at registration with a timestamp. It discusses short quotations with a link, prohibits unauthorised republication and says third-party marks and images identify their subjects without endorsement. This is source context, not permission from this publication to reuse every third-party artwork.</p><p>The source’s disclaimers promise no win, bonus or result, leave withdrawal amounts and timing to the operator, direct account and payment disputes to it, and allow editorial updates without notice. Its legal section names Brazilian consumer law and the Marco Civil da Internet, an eighteen-and-over requirement and the published version as current. These statements have not been adopted here as local gaming eligibility or an enforceability decision.</p>');append(form);
 }
 if(key==='luzonslots_23f4b789500390'){
  intro('Reading the Archived Support Page');
  replace('A genuine operator\'s support team can resolve account issues through technical access without asking for credentials.','The source does not document backend access or guarantee a resolution. Its warning is to withhold passwords and codes.');
  replace('Readers in other countries should identify the equivalent consumer-protection or regulatory authority in their own jurisdiction and keep their documentation organised so that any formal complaint can be filed with evidence attached.','Those Brazilian references have not been replaced with an assumed local equivalent. Keeping records does not determine complaint jurisdiction, acceptance or outcome.');
  append('<p>The source’s screenshots and receipts belong in the operator’s appropriate channel. This publisher has no operator chat, cashier or access to game accounts; its editorial form is text-only and does not forward cases. The Portuguese-support FAQ is an archived claim, not verified current availability.</p>');
 }
 if(key==='luzonslots_846b3460b625ad'){
  replace('Use a phrase instead of a single word — longer strings resist brute-force attempts better.','Use an unpredictable, unique password or independently chosen passphrase; a long familiar quotation is not necessarily hard to guess.');
  replace('<td>SMS code did not arrive</td><td>Request the code again and check your spam or junk folder.</td>','<td>Recovery code did not arrive</td><td>The source says request it again and check spam. A spam folder is relevant to email, not an SMS inbox; the table does not specify a delivery channel.</td>');
  replace('<h2>Session Management and Compromised Accounts</h2>','<h2>Session Management</h2>');
  replace('<p>If you suspect someone else','<h2>Suspected Account Compromise</h2><p>If you suspect someone else');
  append('<p>The source’s saved-address and locked-personal-phone suggestions are not authenticity or security guarantees. A bookmark can preserve an incorrect destination. Luzon Slots publishes reference articles and provides no gaming login or password reset.</p>');
 }
 if(key==='luzonslots_9b296c7ddf9ce3'){
  intro('Reading the Archived PIX Guide');
  replace('PIX is specific to Brazil and is not available as a payment method in the Philippines.','PIX remains in its Brazilian source context; it has not been replaced with a Philippine method and no local availability claim is made.');
  replace('<h2>Deposit and Withdrawal Steps</h2>','<h2>Five Deposit Steps in the Source</h2>');
  replace('<p><strong>Withdrawals</strong>','<h2>Four Withdrawal Steps in the Source</h2><p><strong>Withdrawals</strong>');
  replace('Deposits are described as fast because funds flow in one direction. Withdrawals pass through a platform review before funds leave, so they are not instant.','The source describes deposits as usually fast and withdrawals as subject to operator and bank processing. It does not explain a one-way-funds mechanism or guarantee either duration.');
  replace('<h2>Timing, Scam Signals, and Receipts</h2>','<h2>Timing in the Archived Source</h2>');
  replace('The page also includes a table of common scams tied to the payment process:','</p><h2>Three Scam Signals in the Source</h2><p>The page also includes three common scam signals tied to the payment process:');
  replace('it did not come from the platform.','treat the destination with caution; that route alone does not prove who sent it.');
  paragraph('On receipts, the source is direct', '<h2>Keeping the Receipt</h2><p>The source says to keep the receipt until the money is confirmed at its destination. It can document a transaction, but does not alone guarantee reimbursement or settle a dispute. The capture does not enumerate a universal set of receipt fields. Check the recipient before confirming a payment; recounting the original list is not advice to postpone that check until after sending money.</p>');
 }
 if(key==='luzonslots_a906b81eea6321'){
  intro('Reading the Archived Bonus Guide');
  replace('the single most important step','an important step');
  replace('how much real money you need to put through the platform','the qualifying wagering volume described by the offer, rather than how much additional cash must be deposited');
  paragraph('Some offers apply the rollover only', '<p>The source says the calculation base may be the bonus alone or, in some offers, the bonus plus deposit. That distinction matters independently of the multiplier. The worked example below is the source’s illustration, not a current promotion.</p>');
  replace('<td>₱100</td>','<td>R$30</td>');replace('<td>₱2,500</td>','<td>R$750</td>');
  replace('you would need to place ₱2,500 in total wagers within 14 days before the bonus balance becomes withdrawable.','R$30 × 25 = R$750 in qualifying wagers within the illustrative 14 days. This is not a R$750 deposit or a guaranteed withdrawable balance.');
  replace('If the deadline passes before the requirement is met, the bonus and any winnings tied to it are typically forfeited.','The archive does not specify one universal forfeiture rule when a deadline passes.');
  paragraph('Think of it this way:', '<p>Fitting a wagering target into an existing limit is not sufficient to make an offer beneficial or safe. Only eligible bets count at their stated contribution rate, funds can be lost before completing the target, and other conditions may still limit withdrawal.</p>');
  append('<h2>Cancelling an Offer</h2><p>The source says cancellation is generally possible but bonus credit is usually lost. Read the specific treatment of the existing balance and winnings; the capture gives no universal refund rule.</p><h2>The Source’s Two Bonus Questions</h2><p><strong>Can the bonus be withdrawn?</strong> The archived answer says only after the conditions are met; it does not guarantee money will remain. <strong>What is the welcome amount?</strong> It varies by offer, so the source points to the offer screen at the relevant time.</p>');
 }
 if(key==='luzonslots_ab2b99c67823e4'){
  replace('If you find yourself reading game guides while at work or during class, that constant preoccupation with betting is itself a warning sign worth noticing.','The source flags persistent preoccupation with betting, including during work or study; merely reading one article is not itself a diagnosis.');
  replace('Most platforms that host real-money games offer some form of self-management tool. The exact path varies, but the categories are consistent across the industry:','The source discusses deposit limits, time alerts and self-exclusion, with menu paths varying by platform. The following explanations do not verify every operator’s tools:');
  replace('Temporarily or permanently blocks access to the account.','Restricts account access under the operator’s particular rules; duration and scope are not specified by this capture.');
  paragraph('The archived Brazilian source points readers', '<p>The archived source names Brazil’s CVV and its chat, and describes a local health-unit route to CAPS. These remain Brazilian source context without an unverified phone number, hours, availability claim or assumed Philippine replacement.</p>');
 }
 if(key==='luzonslots_dc1574656051ba'){
  draft.summary=draft.summary.replace('archived Brazilian feedback form','archived Brazilian feedback information page');
  replace('limits of its feedback form','limits of its feedback information page');append(form);
 }
 if(key==='luzonslots_ddc81b1225922f'){
  replace('Figures related to slot games are drawn from each provider\'s official material, copied without rounding and without inventing values.','The source says its slot figures are copied from provider material without rounding or invented values. Here archived source cards and separately identified studio excerpts are distinguished; not every card figure is directly verified provider data.');
  replace('the account screen takes priority.','the source recommends checking the account screen. That recommendation does not prove a screen’s authenticity or accuracy.');
  replace('Game figures are taken directly from the providers\' official specification sheets.','The archived about page claims game figures come from official provider sheets; this publication does not treat that statement as direct verification of every translated figure.');
  replace('a Brazilian operator\'s self-description','a Brazilian information guide’s self-description');
  replace('Gambling is not available to minors,','The source’s eighteen-and-over rule belongs to its Brazilian context rather than establishing Philippine gaming eligibility,');
  replace('The operator\'s own support channels, as listed on that page, are the official route for urgent help.','The original mentions Brazil’s CVV; it is not operator customer support. No unverified hotline or hours are substituted here.');
 }
 if(key==='luzonslots_ec0c20057cc1eb'){
  intro('Reading the Archived FAQ');
  replace('<p>The original source kept its answers','<h2>How to Read the Short Source Answers</h2><p>The original source kept its answers');
  replace('<h2>Getting Started:','<h2>Source Navigation and Topic Blocks</h2><p>The original organises account, PIX, mobile, bonus and protection topics into blocks. Its four shortcuts lead to getting started, PIX, games and caution; they are described here rather than presented as operator controls.</p><h2>Getting Started:');
  replace('the foundational rule of responsible gaming that every reputable platform expects its users to follow.','the source’s spending-limit suggestion, not evidence about every operator’s standards or a safe loss amount.');
  paragraph('For readers in the Philippines who are unfamiliar', '<p>The source does not state a minimum deposit. A limit chosen by a reader is different from an operator’s transaction minimum, and neither establishes a safe amount to lose.</p>');
  paragraph('The archived source focused specifically on PIX', '<p>The source’s PIX answer says to use the official cashier. That is an archived claim, not proof that a payment is safe or a recipient authentic. PIX remains Brazilian context and has not been replaced with a Philippine payment method. Read the full destination and recipient details rather than relying on a familiar-looking screen.</p>');
  paragraph('A slot game with an RTP of 96%', '<p>As a mathematical illustration, a 96% theoretical RTP does not promise 96 units back from a particular 100 units wagered in one session. Published RTP describes a long-run model, not a personal refund, minimum prize or exact hit frequency. Short-run returns may vary widely.</p>');
  paragraph('What RTP does tell you', '<p>Holding the calculation model and amount wagered equal, theoretical RTP of 97% corresponds to a smaller theoretical house edge than 92%. This comparison is illustrative and does not guarantee that a particular player loses less in either session.</p>');
  paragraph('When evaluating any slot game', '<p>Look for a title’s own rules and information panel, whose labels vary by game. This article does not establish that every provider publishes one figure, that every installation uses it or that an independent lab verified the particular game shown.</p>');
  replace('Both patterns are well-documented psychological traps in gambling behaviour.','Neither a winning nor a losing streak guarantees the next outcome.');append(form);
 }
 if(key==='luzonslots_fa0068e38cf957'){
  replace('<p>The source\'s own table illustrates','<h2>Potential Profit and Loss</h2><p>The source’s own table illustrates');
  replace('four events each with a 60% individual chance of winning combine to produce roughly a 13% chance of the accumulator hitting.','four hypothetical independent events, each assigned a 60% chance, give 0.6 × 0.6 × 0.6 × 0.6 = 0.1296, about 13%, for all four. Independence is an assumption; these are not verified market probabilities, and correlated events cannot use that multiplication without adjustment.');
  replace('so only small stakes are advisable.','and presents small stakes as its suggestion, not a safe wager size.');
  replace('<h2>Live Betting and the Cash-Out Option</h2>','<h2>Live Betting</h2>');
  replace('<p>Some platforms offer','<h2>The Cash-Out Option</h2><p>Some platforms offer');
  append('<h2>The Two Source FAQ Answers</h2><p><strong>Can a bookmaker refuse a bet?</strong> The source says it can under its rules and limits. <strong>What minimum is needed?</strong> It varies by market and the accepted amount is displayed on the slip. These are archived statements, not this publication’s betting service.</p><table><caption>Source examples of gross return, profit and loss</caption><thead><tr><th>Stake</th><th>Decimal odds</th><th>Gross return if won</th><th>Profit if won</th><th>Loss if lost</th></tr></thead><tbody><tr><td>R$10</td><td>1.80</td><td>R$18</td><td>R$8</td><td>R$10</td></tr><tr><td>R$20</td><td>2.50</td><td>R$50</td><td>R$30</td><td>R$20</td></tr></tbody></table><p>These simple decimal-odds examples assume the stated market is settled as a straightforward win or loss. Cash-out need not return the full stake and is not guaranteed for every bet.</p>');
 }
 if(key==='mindanaoslots_02bbd4dfbeadbb'){
  replace('They do not apply to this information website,','They are not adopted as this publication’s service terms,');
  replace('the version displayed inside a user\'s own account is the authoritative one.','the source directs readers to the account display. That direction is not proof that every screen is authentic or current.');
  replace('Messages are stored privately for admin review.','Submitted names and messages are stored privately for admin review, without a guaranteed answer.');
  append('<h2>Archived Source Age, Reuse and Disclaimers</h2><p>The 777rr terms describe an adult slot-concept guide, allow short linked quotations, prohibit deceptive sites and requests for other people’s data, and identify marks as their owners’ property. The clause is not a licence from this publisher to reuse all third-party art.</p><p>The source disclaims guaranteed gains, bonuses and results and states that gaming losses cannot be attributed to its information pages. It permits pages to be updated, merged or removed. These are archived clauses, not a ruling on liability or enforceability. Its legal section names Brazilian consumer law, the Marco Civil da Internet, an eighteen-and-over requirement and the published version. Those references do not establish Philippine gaming eligibility or adopt that law as this publication’s own service terms.</p>');
 }
 if(key==='mindanaoslots_23f4b789500390'){
  intro('Reading the Archived Support Note');
  draft.summary='The four reporting details and short provider-history claim in the archived 777rr support note, with a clear distinction between source statements and processes the capture does not document.';
  replace('<h2>How Live Chat Connects to Provider History</h2>','<h2>The Source’s Provider-History Claim</h2>');
  replace('a practical framework that applies broadly across the industry','a short reporting checklist rather than a verified industry-wide workflow');
  replace('<strong>Schedule</strong>','<strong>Time</strong>');
  paragraph('These four items form a practical checklist.', '<p>These four details can make a report easier to locate. They do not guarantee that a support team can identify a particular round or resolve it quickly. The source gives no response time, required file format or case-escalation workflow.</p>');
  paragraph('The Canal section reveals an important structural detail:', '<p>The Canal section says that 777rr’s chat consults provider history. That is the complete archived claim. It does not establish a direct developer connection, the storage system, an agent’s permissions or how a case is escalated. No backend architecture can be inferred from that sentence.</p>');
  paragraph('Understanding this distinction helps', '<p>Account support and a game developer are distinct roles, but this archive does not document which records either can view. A report can identify the game, approximate time, amount and screen message without claiming that a particular log is a definitive or accessible record.</p>');
  replace('the pattern holds:','the checklist can organise a question:');append(form);
 }
 if(key==='mindanaoslots_348afb898dadb4'){
  intro('Reading the Archived Mobile Guide');
  append('<p>The original limits section also names Brazil’s CVV. It is retained as historical context without an unverified contact number or assumed local replacement. This publisher creates no gaming account, processes no payments and distributes no independent APK. A shortcut is browser access, not proof of an authenticated installation.</p>');
 }
 if(key==='mindanaoslots_5ea496afdccf97'){
  replace('is a Brazilian slot platform\'s registration screen.','is a short registration-information page about a Brazilian slot platform; the capture does not establish a working account form.');
  const $=load(draft.bodyHtml),list=$('ol').first();if(list.find('li').length!==4)throw Error('Registration label count changed');list.html('<li><strong>Cadastro (Registration)</strong> — The source’s first label; it does not show a redirect or functional entry screen.</li><li><strong>Dados (Details)</strong> — A label for details; no fields, age checks or document validation are specified.</li><li><strong>Código (Code)</strong> — A code is named, but its channel, purpose and validation steps are not described. It does not prove contact ownership, identity verification or two-factor authentication.</li><li><strong>Senha (Password)</strong> — The password label appears last; no length or complexity rule is supplied.</li>');draft.bodyHtml=$('body').html();
  paragraph('Each step functions as a gate.', '<p>The four labels do not document error handling, duplicate checks, temporary tokens, cookie expiry or a restart sequence. Those behaviours must not be invented from an outline. If reading a current operator’s terms, distinguish the information it actually supplies from assumptions suggested by familiar labels.</p>');
  replace('This suggests the platform may offer a free-play option separate from the registered account, letting users learn game mechanics before committing funds.','The phrase “when available” is conditional; it does not establish an unregistered, separate free-play service or demonstrate that a demo currently exists. A demonstration does not predict paid outcomes.');
 }
 if(key==='mindanaoslots_98d957036cca36'){
  replace('It does not operate a messaging channel, process registrations, handle deposits or withdrawals, or create gaming accounts.','It has a private editorial message form, but it does not provide operator support, process gaming registrations, handle deposits or withdrawals, or create gaming accounts.');
  paragraph('Because the Mindanao Slots pages contain no submission forms', '<p>The archived source says it had no form and kept technical visit records such as time, IP and page path. That source statement does not describe this publication’s optional editorial form and does not prove that technical records are incapable of identifying a person.</p>');
  replace('such as identity documents or payment credentials','such as CPF (Brazil’s personal tax-registration number) and a PIX key');
  replace('the editorial messaging feature on this site, if you choose to use it, is stored privately for admin review.','submitted names and messages from this publication’s editorial form are stored privately for admin review.');
  replace('Gathering your details before you open a support ticket saves time and reduces the chance of having to repeat yourself.','Gathering details can clarify the reported sequence; it does not guarantee faster resolution.');
  append('<p>The source’s receipt and screenshot advice is for the operator’s suitable channel. This publication has no attachment or reply thread, makes no response promise, and does not forward a message to the operator.</p>');
 }
 if(key==='mindanaoslots_a906b81eea6321'){
  replace('Every spin or round played while the bonus balance is active counts toward that 540-unit target, regardless of whether individual rounds win or lose.','Only qualifying wagers count toward the R$540 illustrative target at the rate defined by the offer. A win or loss does not by itself decide whether a wager qualifies.');
  const $=load(draft.bodyHtml),start=$('h2').filter((_,e)=>$(e).text()==='Base-Game Versus Feature-Game Descriptions');if(start.length!==1)throw Error('Feature glossary section changed');let n=start.next();while(n.length&&n[0].tagName!=='h2'){const next=n.next();n.remove();n=next}start.replaceWith('<h2>Promotional Spins and In-Game Features</h2><p>The source concerns promotional free-spin winnings credited to a bonus balance. A free-spin feature triggered inside a game is a different concept; the shared words do not establish the same wallet or wagering conditions. This short archive supplies no particular game’s trigger rules, RTP or feature terms.</p><p>Its R$18 × 30 example is wagering arithmetic, not a deposit requirement, a promise that funds last long enough, or proof of automatic conversion after every other condition is met.</p>');draft.bodyHtml=$('body').html();
  replace('None of these details appear on the archived source page,','The archive supplies the 30× example but not the broader calculation base, eligibility, caps or deadlines listed above,');
 }
 if(key==='mindanaoslots_ab2b99c67823e4'){
  replace('as they appear in provider documentation','from archived source pages and separately identified studio material where available');
  replace('the sooner help arrives, the easier it is to return to a normal routine.','the source encourages early support, without guaranteeing a recovery timetable or outcome.');
  append('<h2>Help References in the Original Page</h2><p>The <a href="'+input.sourceUrl+'">complete 777rr responsible-play page</a> names Brazil’s CVV and chat, SUS follow-up through CAPS, and Jogadores Anônimos groups in Brazilian cities. These are archived source references, not operator customer service or a verified Philippine replacement. No unverified phone number, hours, cost or availability promise is supplied here.</p><h2>Entertainment Spending and Monthly Records</h2><p>The source advises ending a session at a preset limit even when ahead, and writing down wins and losses to see monthly spending. A record can clarify money movements but cannot predict a future result. The archive’s statement that games favour the house over the long run is not a forecast of a particular reader’s session.</p>');
 }
 if(key==='mindanaoslots_dc1574656051ba'){
  replace('was a minimal Brazilian Portuguese feedback form.','was a short Brazilian Portuguese feedback information page, not a demonstrated working form.');
  replace('Reviewing these first ensures your feedback adds new value rather than repeating already-covered ground.','Reviewing these may help you identify what still needs explanation; it does not guarantee that a suggestion is new or acted on.');
  replace('messages are stored privately for editorial review.','submitted names and messages are stored privately for editorial review.');
  replace('no guaranteed response time.','no guaranteed answer or response time.');
  append('<p>Message text is excluded from Umami events, rather than being unstored. There is no email field, attachment, public board or reply thread. The form-security cookie is not a message-retention schedule.</p>');
 }
 if(key==='mindanaoslots_fa0068e38cf957'){
  replace('directly controls how long your balance lasts.','changes the nominal number of stakes a fixed balance can fund, ignoring any returns or additional money. It does not determine actual session length.');
  replace('you can make 100 spins.','50 ÷ 0.50 = 100 nominal stakes before accounting for returns.');
  replace('you get only 10 spins from the same balance.','50 ÷ 5 = 10 nominal stakes under the same no-return calculation.');
  replace('The source example shows how 0.50 per spin yields 100 spins from 50 units, while 5.00 yields only 10.','The source divides a fixed R$50 balance by R$0.50 or R$5, giving 100 or 10 nominal stakes while ignoring returns.');
  paragraph('Smaller bets stretch your session,', '<p>These are the source’s Brazilian-real examples, R$50 ÷ R$0.50 and R$50 ÷ R$5. They are simple divisions, not guaranteed spin counts, session durations or forecasts. Actual returns, feature rules and decisions to stop change the sequence.</p>');
  replace('This prevents chasing losses, which often leads to larger spending.','A preset boundary does not guarantee that a person follows it or prevent further losses.');
  replace('Choose a size that keeps your session length within a comfortable range.','That division is not a way to guarantee a comfortable or safe session length.');
  replace('Instant — resolved each spin','Timing and retained feature states vary by game');
  replace('Delayed — resolved at match end','Settled under the selected market’s rules; not necessarily at match end');
  replace('Fixed at time of bet (odds)','Quoted decimal odds subject to market settlement terms');
  replace('Number of spins depends on bet size','Nominal stake count also changes with returns and feature rules');
  replace('helps you choose the format that suits your preferences and apply the right limit-setting strategy to each.','helps distinguish two descriptions; it does not establish a preferable format, a profitable strategy or safe stakes.');
 }
 if(key==='mutyaslots_98d957036cca36'){
  intro('Reading the Archived Contact Guide');
  replace('PIX is a payment system used in Brazil and is not available as a payment method for Philippine operators.','PIX remains in its Brazilian source context and has not been replaced with a Philippine method; no local availability claim is made.');
  replace('practical advice for getting faster resolution','advice for making the report clearer, without guaranteeing faster resolution');
  replace('Messages are stored privately for admin review','Submitted names and messages are stored privately for admin review');
  replace('feedback that gets results','clear editorial feedback');
  append('<p>The receipt step is for the operator’s appropriate channel, not this publication’s attachment-free form. A message here is not forwarded to operator support. Message text is excluded from Umami events; the form-security cookie is not a message-retention schedule.</p>');
 }
 if(key==='mutyaslots_b82952b97ac953'){
  replace('These analytics are aggregated and do not identify individual visitors.','Umami is used for readership statistics; that does not establish that every technical record is anonymous or that optional editorial names and messages are not stored.');
  replace('This framework applies to the original Brazilian site and does not directly govern this information website\'s operations in the Philippines.','That is the archived source’s legal-basis statement, not this publication’s territorial applicability ruling.');
  replace('Because the source collects no identifying information, such requests typically yield brief responses.','The source says these responses tend to be brief because it claims not to identify visitors; its simultaneous IP-recording statement should not be treated as proof of complete anonymity.');
  append('<h2>The Original Ten-Stage Privacy Timeline</h2><ol><li><strong>Start:</strong> the source says no name, CPF, phone or email is requested for reading.</li><li><strong>During the visit:</strong> it records IP, browser, time and page paths.</li><li><strong>Purpose:</strong> stability, bot/attack protection and aggregate reading statistics.</li><li><strong>Legal basis:</strong> the source cites legitimate interest under LGPD, without an applicability decision here.</li><li><strong>Processors:</strong> hosting/security providers are named by role, with no data sale claimed.</li><li><strong>Cookies:</strong> it describes only technically necessary cookies.</li><li><strong>Afterwards:</strong> records are discarded or their origin removed when technical need ends; no fixed period is given.</li><li><strong>Rights:</strong> the source describes asking about held data and requesting access, correction or deletion.</li><li><strong>External destinations:</strong> their own privacy notices apply to their services.</li><li><strong>Contact:</strong> at capture, the responsible party said it would still announce a request channel; no functioning source contact route is established.</li></ol><h2>Further Sharing, Security and Policy Changes</h2><p>The source additionally names Cloudflare, aggregate statistics, overseas servers under Brazilian legal safeguards, and authority requests limited by law. It claims HTTPS-only access and no banking/document requests, discusses Android/iPhone parental controls, and says changes take effect through publication. These are archived claims, not proof of present compliance, guaranteed device blocking or this publication’s data-retention policy.</p>');append(form);
 }
 if(!draft.bodyHtml.includes(input.sourceUrl))append('<p>Original context: <a href="'+input.sourceUrl+'">complete archived source page</a>.</p>');
 draft.claims=[];
};
