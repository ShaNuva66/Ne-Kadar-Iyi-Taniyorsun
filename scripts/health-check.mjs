const baseUrl = process.env.HEALTH_URL || `http://localhost:${process.env.PORT || 3001}/api/health`;

try {
  const response = await fetch(baseUrl);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = await response.json();
  if (!data.ok) {
    throw new Error("Health endpoint returned ok=false");
  }
  console.log(`ok - ${data.questions} questions, ${data.rooms} active rooms`);
} catch (error) {
  console.error(`Health check failed: ${error.message}`);
  process.exit(1);
}
