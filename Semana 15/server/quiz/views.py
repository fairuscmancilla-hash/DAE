from django.db.models import Count
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import filters, viewsets
from rest_framework.authentication import TokenAuthentication
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Exam, Question
from .permissions import AgentPermission
from .serializers import ExamSerializer, QuestionSerializer


class QuizAccessMixin:
    """The quiz keeps its role rule (person / agent / reader) on top of identity.

    People in the browser send a JWT. The headless agent from week 8 (quizctl and the gateway)
    keeps its own per-account DRF token, issued from the admin and revocable there.
    """

    authentication_classes = [JWTAuthentication, TokenAuthentication]
    permission_classes = [IsAuthenticated, AgentPermission]


class ExamViewSet(QuizAccessMixin, viewsets.ModelViewSet):
    serializer_class = ExamSerializer
    queryset = Exam.objects.annotate(question_count=Count("questions")).order_by("id")


@extend_schema_view(
    list=extend_schema(
        parameters=[
            OpenApiParameter("exam", int, description="Solo las preguntas de este examen."),
        ]
    )
)
class QuestionViewSet(QuizAccessMixin, viewsets.ModelViewSet):
    serializer_class = QuestionSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["text"]

    def get_queryset(self):
        queryset = Question.objects.select_related("exam").prefetch_related("choices")
        exam = self.request.query_params.get("exam")
        if exam and exam.isdigit():
            queryset = queryset.filter(exam_id=int(exam))
        return queryset
