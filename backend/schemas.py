"""Admin request bodies, with the same limits as the previous zod schemas."""
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field


class Body(BaseModel):
    model_config = ConfigDict(strict=True, extra="ignore")


def Str(maximum: int, minimum: int = 0):
    return Annotated[str, Field(min_length=minimum, max_length=maximum)]


SortOrder = Annotated[int, Field(ge=0, le=9999)]


class SocialLink(Body):
    label: Str(80)
    platform: Str(60)
    url: Str(400)


class Profile(Body):
    brandName: Str(60, 1)
    fullName: Str(120, 1)
    headline: Str(200, 1)
    subheadline: Str(600)
    statusText: Str(100)
    availabilityLabel: Str(100)
    availabilityState: Literal["available", "limited", "busy"]
    roles: Annotated[list[Str(80)], Field(max_length=20)]
    bio: Str(3000)
    educationInstitution: Str(200)
    educationProgram: Str(200)
    educationNote: Str(500)
    technicalBackground: Str(3000)
    ojtOrganization: Str(200)
    ojtRole: Str(140)
    ojtSummary: Str(2000)
    ojtMediaUrl: Str(500)
    avatarUrl: Str(500)
    email: Str(180)
    phonePublic: Str(60)
    socialLinks: list[SocialLink]


class Project(Body):
    title: Str(160, 1)
    summary: Str(400) = ""
    description: Str(4000) = ""
    category: Str(80) = "Software & Web"
    technologies: Annotated[list[Str(60)], Field(max_length=20)] = []
    imageUrl: Str(500) = ""
    liveUrl: Str(500) = ""
    repoUrl: Str(500) = ""
    devStatus: Str(80) = "In Development"
    roleNotes: Str(600) = ""
    isFeatured: bool = False
    isPublished: bool = True
    sortOrder: SortOrder = 0


class Creative(Body):
    category: Literal["content", "literary", "research", "design"]
    title: Str(180, 1)
    description: Str(4000) = ""
    thumbnailUrl: Str(500) = ""
    externalUrl: Str(500) = ""
    fileUrl: Str(500) = ""
    fileName: Str(240) = ""
    workDate: Str(40) = ""
    publicationStatus: Str(80) = "Draft"
    audienceNote: Str(200) = ""
    isPublished: bool = False
    sortOrder: SortOrder = 0


class Expertise(Body):
    category: Literal["software", "it_ops", "electronics", "admin"]
    title: Str(140, 1)
    description: Str(1000) = ""
    levelLabel: Str(80) = ""
    evidenceText: Str(600) = ""
    relatedProjectId: Annotated[int, Field(gt=0)] | None = None
    isPublished: bool = True
    sortOrder: SortOrder = 0


class Service(Body):
    title: Str(160, 1)
    category: Str(80, 1)
    description: Str(1500)
    startingPrice: Str(80) = ""
    availability: Str(80) = "Open for inquiry"
    requirements: Str(800) = ""
    isPublished: bool = True
    sortOrder: SortOrder = 0


class Component(Body):
    name: Str(160, 1)
    category: Str(80, 1)
    specification: Str(400) = ""
    unitPrice: Str(20) | None = None
    currency: Str(10) = "PHP"
    stockStatus: Str(60) = "Verify availability"
    stockQty: Annotated[int, Field(ge=0, le=999999)] | None = None
    notes: Str(500) = ""
    isPublished: bool = True
    sortOrder: SortOrder = 0


class CalendarEntry(Body):
    title: Str(160, 1)
    eventDate: Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")]
    endDate: Str(10) = ""
    status: Literal["available", "busy", "scheduled", "deadline", "consultation"]
    publicSummary: Str(400) = ""
    privateNotes: Str(1500) = ""
    isPublic: bool = True


class Reference(Body):
    name: Str(160, 1)
    designation: Str(160, 1)
    organization: Str(200, 1)
    contactDetails: Str(240) = ""
    contactPermitted: bool = False
    relationshipContext: Str(500) = ""
    letterUrl: Str(500) = ""
    isPublished: bool = False
    sortOrder: SortOrder = 0


class ChecklistItem(Body):
    id: Str(60)
    label: Str(300)
    done: bool


class MonthlyReview(Body):
    reviewMonth: Annotated[str, Field(pattern=r"^\d{4}-\d{2}$")]
    checklist: list[ChecklistItem]
    notes: Str(3000) = ""
    markComplete: bool = False
