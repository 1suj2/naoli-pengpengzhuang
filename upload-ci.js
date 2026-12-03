// 脑力碰碰撞 - GitHub Actions 云端上传脚本
// 密钥从环境变量 WX_UPLOAD_KEY 写入 private.key（由 workflow 处理）
const path = require('path');
const ci = require('miniprogram-ci');

(async () => {
  const project = new ci.Project({
    appid: 'wxcb646d4f2bbe1b9fe',
    type: 'miniGame',
    projectPath: path.resolve(__dirname, 'minigame-quiz-blocks'),
    privateKeyPath: path.resolve(__dirname, 'private.key'),
    ignores: ['node_modules/**/*'],
  });
  const result = await ci.upload({
    project,
    version: '1.0.0',
    desc: '脑力碰碰撞 首个版本',
    setting: { es6: true, minified: true },
  });
  console.log('UPLOAD_SUCCESS');
  console.log(JSON.stringify(result, null, 2));
})().catch((err) => {
  console.error('UPLOAD_FAILED:', err && err.message ? err.message : err);
  process.exit(1);
});
