"""A job for UpFork's install check (irinlayer/builder/check.mjs, "format": "mobile"), made as the API makes one: the
product's files under src/ at their paths as buyers get them (its code, its demos, and the assets the import plan
keeps), the README's App.tsx showing the first demo inside Gesture Handler's root, and its packages.

python -I check-job.py <work-dir>
"""
import json
import shutil
import sys
from pathlib import Path

work = Path(sys.argv[1])
product = Path(__file__).resolve().parents[4] / "products" / "swivel-rail"
src = work / "src"
if src.exists():
    shutil.rmtree(src)
for rel in ["components", "lib", "demos"]:
    shutil.copytree(product / rel, src / rel)
for f in (product / "assets").rglob("*"):
    if f.is_file() and "@" not in f.name and f.suffix != ".txt":
        dest = src / f.relative_to(product)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(f, dest)
app = """import { GestureHandlerRootView } from 'react-native-gesture-handler';

import Store from './demos/store';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Store scheme="light" />
    </GestureHandlerRootView>
  );
}
"""
deps = ["expo-font", "expo-haptics", "react-native-gesture-handler", "react-native-reanimated", "react-native-safe-area-context", "react-native-svg", "react-native-worklets"]
(work / "job.json").write_text(json.dumps({"format": "mobile", "workDir": str(work), "app": app, "webEntry": None, "dependencies": deps}, indent=1), encoding="utf8")
print(work / "job.json")
