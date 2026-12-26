// Connects React to the 3D warehouse in scene.js.
import { useEffect, useRef, useState } from 'react';
import { createScene } from './scene.js';

export default function Warehouse({ medicines, selectedId, orderCount, onSelect }) {
  const box = useRef(null);
  const scene = useRef(null);
  const lastCount = useRef(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      scene.current = createScene(box.current, onSelect);
    } catch {
      setFailed(true); // the browser has no 3D support; the lists still work
    }
    return () => scene.current?.dispose();
  }, []);

  useEffect(() => scene.current?.showStock(medicines), [medicines]);
  useEffect(() => scene.current?.focus(selectedId), [selectedId]);
  useEffect(() => {
    if (orderCount === lastCount.current + 1) scene.current?.driveVan(); // one new order was sent
    lastCount.current = orderCount;
  }, [orderCount]);

  return <div className="warehouse" ref={box}>{failed && <p>This browser cannot show the 3D warehouse. The lists still work.</p>}</div>;
}
