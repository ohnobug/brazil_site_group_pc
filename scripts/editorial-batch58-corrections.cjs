// Root read the complete archived support page and its earlier structurally valid draft.
module.exports=({input,draft})=>{
 if(input.id!=='region_art_hiwagabet_23f4b789500390')throw Error('Unexpected held reference');
 const rep=(a,b)=>{if(!draft.bodyHtml.includes(a))throw Error('Frozen wording changed: '+a);draft.bodyHtml=draft.bodyHtml.replaceAll(a,b)};
 draft.summary='The archived amourpg support page names three questions before payment: the minimum amount, withdrawal timing and promotion rules. Hiwaga Bet explains that source rather than providing its chat or payment services.';
 rep('knowing the smallest sum accepted helps avoid failed or rejected transactions.','the source suggests asking what minimum applies; an answer does not guarantee that a payment will be accepted.');
 rep('understanding how long payouts typically take sets realistic expectations.','ask what timeframe the operator states; the archive supplies no measured deadline.');
 rep('Sticking to verified channels helps protect personal and financial information.','A claimed official channel is not itself proof of authenticity or a successful outcome; compare the complete hostname with one established through a reliable source.');
 rep('explains available payment options and transaction record checks.','discusses the source’s PIX context and transaction-record checks; it is not a list of verified current payment services.');
 rep('Messages are stored privately for admin review. There is no email field, no attachment support, and no guaranteed reply time.','Submitted names and messages are stored privately for administrators. There is no email field, attachment, public board, reply thread or guaranteed answer. Message text is excluded from Umami events but remains stored. The approximately six-hour form-security cookie is not a deletion schedule.');
 rep('>Login</a>','>Account access guide</a>');
 draft.bodyHtml+='<p>The three question topics and chat instruction above are archived operator claims, not a test of current service. Hiwaga Bet has no gaming accounts, deposits, withdrawals or independent APK. Do not send passwords, codes, documents or payment details to its editorial form; it does not forward messages to the operator.</p>';
};
