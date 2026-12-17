function handler(req, res) {
  res.status(200).json({
    ok: true,
    provider: 'nvidia',
    model: process.env.NVIDIA_MODEL || 'qwen/qwen4-35b-a3b',
    hasKey: Boolean(process.env.NVIDIA_API_KEY),
  });
}

module.exports = handler;
