import { NumberPair, NumberPairHead } from "@dreamlake/uikit";

export function GripperSpec() {
  return (
    <div className="w-full max-w-sm">
      <NumberPairHead label="Gripper" unit="%" />
      <NumberPair label="Left" measured={68.5} target={55} range={[0, 100]} />
      <NumberPair
        label="Right"
        measured={65.6}
        target={50.8}
        range={[0, 100]}
      />
    </div>
  );
}
