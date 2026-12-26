import { useRef, useState } from 'react';

/** A command with a button that copies exactly this command. */
export function CopyCommand({ command, label }: { command: string; label: string }) {
  const code = useRef<HTMLElement>(null);
  const [message, setMessage] = useState('');

  const copy = async () => {
    setMessage(''); // so that a second copy is announced again
    try {
      await navigator.clipboard.writeText(command);
      setMessage('Copied');
    } catch {
      // No permission, or no clipboard at all on a page without https.
      const selection = window.getSelection();
      if (code.current && selection) selection.selectAllChildren(code.current);
      setMessage('The browser did not allow copying. The command is selected: copy it with Ctrl+C or Cmd+C.');
    }
  };

  return (
    <div className="command">
      <code ref={code}>{command}</code>
      <button type="button" onClick={copy}>{label}</button>
      <span role="status">{message}</span>
    </div>
  );
}
