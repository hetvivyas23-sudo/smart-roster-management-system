let activeDialog = null;

export function requestManagerPassword() {
  if (activeDialog) {
    return activeDialog;
  }

  activeDialog = new Promise((resolve) => {
    const dialog = document.createElement("dialog");

    dialog.setAttribute("aria-labelledby", "manager-title");

    dialog.style.cssText = `
      position: fixed;
      inset: 0;
      margin: auto;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 28px;
      width: min(420px, 90vw);
      height: fit-content;
      max-height: 90vh;
      overflow-y: auto;
      box-sizing: border-box;
      background: white;
      color: #0f172a;
      box-shadow: 0 20px 60px rgba(0,0,0,0.25);
      font-family: Arial, sans-serif;
    `;

    dialog.innerHTML = `
      <form>
        <div style="
          background: #dbeafe;
          color: #2563eb;
          padding: 12px;
          border-radius: 12px;
          width: fit-content;
          font-size: 24px;
        ">🔒</div>

        <h2 id="manager-title"
          style="margin: 18px 0 10px; font-size: 23px; font-weight: 700;">
          Manager Authorization
        </h2>

        <p style="
          color: #64748b;
          font-size: 14px;
          line-height: 1.6;
          margin-bottom: 16px;
        ">
          Enter your manager password to perform
          this operation.
        </p>

        <label for="manager-password"
          style="font-size: 14px; font-weight: 600;">
          Manager Password
        </label>

        <div style="
          display: flex;
          gap: 8px;
          margin-top: 8px;
        ">
          <input
            id="manager-password"
            type="password"
            placeholder="Enter password"
            autocomplete="off"
            required
            style="
              flex: 1;
              min-width: 0;
              padding: 12px;
              border: 1px solid #cbd5e1;
              border-radius: 8px;
              font-size: 14px;
            "
          />

          <button
            type="button"
            id="toggle-password"
            style="
              border: 1px solid #cbd5e1;
              background: white;
              border-radius: 8px;
              padding: 10px;
              cursor: pointer;
            "
          >Show</button>
        </div>

        <div style="
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 24px;
        ">
          <button
            type="button"
            id="cancel-manager"
            style="
              padding: 11px 18px;
              background: white;
              border: 1px solid #cbd5e1;
              border-radius: 8px;
              cursor: pointer;
            "
          >Cancel</button>

          <button
            type="submit"
            style="
              padding: 11px 18px;
              background: #2563eb;
              color: white;
              border: none;
              border-radius: 8px;
              cursor: pointer;
              font-weight: 600;
            "
          >Authorize</button>
        </div>
      </form>
    `;

    const style = document.createElement("style");

    style.textContent = `
      dialog::backdrop {
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(3px);
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(dialog);

    const form = dialog.querySelector("form");
    const input = dialog.querySelector("#manager-password");
    const toggle = dialog.querySelector("#toggle-password");
    const cancel = dialog.querySelector("#cancel-manager");

    function finish(password) {
      input.value = "";
      dialog.close();
      dialog.remove();
      style.remove();
      activeDialog = null;
      resolve(password);
    }

    toggle.addEventListener("click", () => {
      const hidden = input.type === "password";

      input.type = hidden ? "text" : "password";
      toggle.textContent = hidden ? "Hide" : "Show";
    });

    cancel.addEventListener("click", () => {
      finish(null);
    });

    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      finish(null);
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      if (input.value) {
        finish(input.value);
      }
    });

    dialog.showModal();
    input.focus();
  });

  return activeDialog;
}