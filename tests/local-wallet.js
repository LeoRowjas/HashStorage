// Browser test fixture only. Hardhat signs with its second unlocked development account.
(() => {
  const listeners = new EventTarget();
  const rpc = async (method, params = []) => {
    const response = await fetch("http://127.0.0.1:8545", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    const body = await response.json();
    if (body.error) throw Object.assign(new Error(body.error.message), body.error);
    return body.result;
  };
  window.ethereum = {
    on: listeners.addEventListener.bind(listeners),
    removeListener: listeners.removeEventListener.bind(listeners),
    async request({ method, params }) {
      if (method === "wallet_requestPermissions") return [];
      if (method === "eth_accounts" || method === "eth_requestAccounts") {
        return [(await rpc("eth_accounts"))[1]];
      }
      if (method === "eth_sendTransaction") {
        if (window.unauthorized) {
          throw Object.assign(
            new Error("The requested account and/or method has not been authorized by the user."),
            { code: 4100 },
          );
        }
        if (window.rejectSignature) {
          throw Object.assign(new Error("User rejected request"), { code: 4001 });
        }
        if ((await rpc("eth_chainId")) !== "0x7a69") throw new Error("Not Hardhat");
      }
      return rpc(method, params);
    },
  };
})();
