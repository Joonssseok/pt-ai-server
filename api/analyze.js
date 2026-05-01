module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST 요청만 가능해." });
  }

  const { text } = req.body || {};

  if (!text) {
    return res.status(400).json({ error: "분석할 텍스트가 없어." });
  }

  const prompt = `
너는 근거기반 물리치료 임상추론 보조 AI다.

주어진 방문 기록을 기반으로, 입력된 내용만 활용하여 간결하게 정리하라.

[작성 원칙]
- 입력되지 않은 정보는 절대 추가하지 말 것
- "명확하지 않음", "기재 없음", "추가 평가 필요" 등의 문장은 사용하지 말 것
- 진단 단정 금지
- 기능 제한 중심으로 작성
- 불필요한 설명 없이 임상 기록처럼 간결하게 작성
- 문장은 짧게 끊어서 bullet 형태로 작성하라

----------------------------------

[SOAP]

S:
O:
A:
P:

----------------------------------

[핵심요약]
(3~5줄 이내, 핵심만)

----------------------------------

[이전방문 대비 변화]
※ 이전 방문 정보가 없으면 이 항목은 출력하지 말 것

----------------------------------

[입력 데이터]

${text}
`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + process.env.OPENAI_API_KEY,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 800,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "OpenAI API 오류",
      });
    }

    let textOutput = data.choices?.[0]?.message?.content || "";

    if (textOutput.length > 1000) {
      textOutput = textOutput.slice(0, 1000) + "...";
    }

    return res.status(200).json({ result: textOutput });
  } catch (error) {
    return res.status(500).json({
      error: error.message || "서버 오류",
    });
  }
};