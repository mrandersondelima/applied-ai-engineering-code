import * as poseDetection from '@tensorflow-models/pose-detection';

const detector = await poseDetection.createDetector(
  poseDetection.SupportedModels.MoveNet,
  { modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING }
);

async function board() {
  const [pose] = await detector.estimatePoses(video);
  if (pose) {
    const pt = n => pose.keypoints.find(k => k.name === n);
    const eyeL = pt('left_eye'), eyeR = pt('right_eye');
    if (eyeL.score > 0.4 && eyeR.score > 0.4) {
      const width = Math.hypot(eyeL.x - eyeR.x, eyeL.y - eyeR.y) * 2.5;
      ctx.strokeStyle = 'black'; ctx.lineWidth = 4;
      ctx.strokeRect((eyeL.x + eyeR.x) / 2 - width / 2, (eyeL.y + eyeR.y) / 2 - 12, width, 24);
    }
  }
  requestAnimationFrame(board);
}
