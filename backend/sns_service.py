import logging

try:
    import boto3
    from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError
except ImportError:  # pragma: no cover
    boto3 = None
    BotoCoreError = ClientError = NoCredentialsError = Exception

logger = logging.getLogger(__name__)


class SNSNotificationService:
    """
    Publishes booking confirmation notifications via Amazon SNS using the EC2 IAM Role
    or default AWS SDK credential chain. Never uses hardcoded credentials.
    """

    def __init__(self, topic_arn: str, region_name: str):
        self.topic_arn = (topic_arn or "").strip()
        self.region_name = region_name
        self._client = None

        if self.topic_arn and boto3 is not None:
            try:
                self._client = boto3.client("sns", region_name=self.region_name)
            except Exception as exc:
                logger.warning("Unable to initialize Amazon SNS client: %s", exc)
                self._client = None

    @property
    def enabled(self) -> bool:
        return bool(self.topic_arn and self._client)

    def send_booking_confirmation(self, booking: dict) -> str:
        subject = f"Movie Magic 3D Ticket Confirmed — {booking['bookingId']}"
        message_lines = [
            "Thank you for booking with MOVIE MAGIC 3D.",
            f"Booking ID: {booking['bookingId']}",
            f"Movie: {booking['movieTitle']}",
            f"Theatre: {booking['theatreName']}",
            f"Showtime: {booking['date']} at {booking['time']}",
            f"Seats: {', '.join(booking['seats'])}",
            f"Total Paid: INR {booking['totalAmount']}",
            "",
            "Present your Booking ID or QR code at the auditorium entrance.",
        ]
        message = "\n".join(message_lines)

        if not self.enabled:
            logger.info("SNS simulated confirmation for %s: %s", booking["bookingId"], subject)
            return "Simulated local notification (set SNS_TOPIC_ARN on EC2 for Amazon SNS alerts)"

        try:
            response = self._client.publish(
                TopicArn=self.topic_arn,
                Subject=subject[:100],
                Message=message,
                MessageAttributes={
                    "bookingId": {"DataType": "String", "StringValue": booking["bookingId"]},
                    "movieId": {"DataType": "String", "StringValue": booking["movieId"]},
                },
            )
            msg_id = response.get("MessageId", "dispatched")
            return f"Amazon SNS confirmation sent (MessageId: {msg_id})"
        except (BotoCoreError, ClientError, NoCredentialsError) as exc:
            logger.warning("Amazon SNS publish fallback for %s: %s", booking["bookingId"], exc)
            return "Booking saved; Amazon SNS dispatch deferred (check IAM SNS permissions)"
