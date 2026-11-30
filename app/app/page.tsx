"use client";

import { useEffect, useState } from "react";
import { Browser } from "@/components/Browser";
import { ConnectForm } from "@/components/ConnectForm";
import { clearConnection, type Connection, loadConnection } from "@/lib/connection";

export default function AppPage() {
  const [connection, setConnection] = useState<Connection | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setConnection(loadConnection());
    setReady(true);
  }, []);

  if (!ready) return null;

  if (!connection) return <ConnectForm onConnected={setConnection} />;

  return (
    <Browser
      key={`${connection.provider}:${JSON.stringify(connection)}`}
      connection={connection}
      onDisconnect={() => {
        clearConnection();
        window.location.hash = "";
        setConnection(null);
      }}
    />
  );
}
