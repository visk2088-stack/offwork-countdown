/* 工作提醒统一存为短 WAV，试听、前台提示和 Android 通知使用相同的声音。 */
(function (root) {
  'use strict';
  var rate = 16000;
  var maxSeconds = 5;
  var scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77];

  function wav(samples) {
    var bytes = new Uint8Array(44 + samples.length * 2);
    var view = new DataView(bytes.buffer);
    function tag(at, value) {
      for (var i = 0; i < value.length; i++) bytes[at + i] = value.charCodeAt(i);
    }
    tag(0, 'RIFF');
    view.setUint32(4, bytes.length - 8, true);
    tag(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    tag(36, 'data');
    view.setUint32(40, samples.length * 2, true);
    for (var j = 0; j < samples.length; j++) {
      view.setInt16(44 + j * 2, Math.round(Math.max(-1, Math.min(1, samples[j])) * 32767), true);
    }
    var chunks = [];
    for (var k = 0; k < bytes.length; k += 8192) {
      chunks.push(String.fromCharCode.apply(null, bytes.subarray(k, k + 8192)));
    }
    return btoa(chunks.join(''));
  }

  function melody(notes) {
    if (!/^[1-7]{1,8}$/.test(notes)) throw new Error('用 1 到 7 写下 1～8 个音符，例如 1353');
    var beat = Math.round(rate * 0.23);
    var samples = new Float32Array(notes.length * beat);
    for (var i = 0; i < notes.length; i++) {
      var freq = scale[Number(notes[i]) - 1];
      for (var j = 0; j < beat; j++) {
        var t = j / rate;
        var envelope = Math.min(1, t * 100, (beat - j) / 200) * Math.exp(-10 * t);
        samples[i * beat + j] = 0.42 * Math.sin(2 * Math.PI * t * freq) * envelope;
      }
    }
    return wav(samples);
  }

  async function importFile(file) {
    if (file.size > 24 * 1024 * 1024) throw new Error('请选择 24 MB 以内的音频');
    var decoder = new OfflineAudioContext(1, 1, rate);
    var audio = await decoder.decodeAudioData(await file.arrayBuffer());
    var length = Math.min(rate * maxSeconds, audio.length);
    if (!length) throw new Error('音频文件为空');
    var renderer = new OfflineAudioContext(1, length, rate);
    var source = renderer.createBufferSource();
    source.buffer = audio;
    source.connect(renderer.destination);
    source.start();
    var rendered = await renderer.startRendering();
    var samples = rendered.getChannelData(0);
    // 给截取点留 20 毫秒淡出，避免在波形中间截断产生爆音。
    var fade = Math.min(samples.length, Math.round(rate * 0.02));
    for (var i = 0; i < fade; i++) samples[samples.length - 1 - i] *= i / fade;
    return wav(samples);
  }

  root.WorkChime = {melody: melody, importFile: importFile};
})(typeof window === 'undefined' ? module.exports : window);
