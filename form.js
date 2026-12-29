// Sends the quote form to Web3Forms. The address and access key are added here, in pieces, so bots
// scanning the page can't copy them. The key is public by design: it only sends to one inbox.
const form = document.getElementById('quote-form');
const button = form.querySelector('button');
const status = document.getElementById('form-status');
const label = button.textContent;
const endpoint = ['https://api', 'web3forms', 'com/submit'].join('.');
const accessKey = ['e4de4e9e', '3a93', '459b', 'b4fa', '9e4bb80fd93c'].join('-');

const setSending = (sending) => {
  button.disabled = sending;
  button.textContent = sending ? 'Sending…' : label;
};

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  setSending(true);
  status.textContent = '';
  try {
    const data = new FormData(form);
    data.append('access_key', accessKey);
    const response = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: data, signal: AbortSignal.timeout(20000) });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message);
    location.href = '/thanks/';
  } catch {
    status.textContent = "Sorry, your request didn't send. Please try again, or call or text 412-219-3134.";
    setSending(false);
  }
});

// Makes the button work again if the visitor comes back with the Back button.
addEventListener('pageshow', (e) => e.persisted && setSending(false));
