<?php

namespace App\Entity;

use App\Repository\TicketRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: TicketRepository::class)]
class Ticket
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 20)]
    private string $ticketNumber;

    #[ORM\Column(length: 100)]
    private string $patientLabel;

    #[ORM\Column(length: 30)]
    private string $visitType;

    #[ORM\Column(length: 20)]
    private string $status;

    #[ORM\Column]
    private \DateTimeImmutable $createdAt;

    public function __construct(string $ticketNumber, string $patientLabel, string $visitType = 'Consultation')
    {
        $this->ticketNumber = $ticketNumber;
        $this->patientLabel = $patientLabel;
        $this->visitType = $visitType;
        $this->status = 'WAITING';
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getStatus(): string
    {
        return $this->status;
    }

    public function setStatus(string $status): self
    {
        $this->status = $status;
        return $this;
    }

    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'ticketNumber' => $this->ticketNumber,
            'patientLabel' => $this->patientLabel,
            'visitType' => $this->visitType,
            'status' => $this->status,
            'createdAt' => $this->createdAt->format('H:i:s'),
        ];
    }
}