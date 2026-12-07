<?php

namespace App\Controller;

use App\Entity\Ticket;
use App\Repository\TicketRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Mercure\HubInterface;
use Symfony\Component\Mercure\Update;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/queue')]
class TicketController extends AbstractController
{
    private const MERCURE_TOPIC = 'https://demo.local/queue/updates';

    public function __construct(
        private EntityManagerInterface $em,
        private TicketRepository $repo,
        private HubInterface $hub
    ) {}
    
        //get list of Tikctes
    #[Route('/tickets', name: 'queue_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $tickets = $this->repo->findBy([], ['id' => 'DESC']);
        return $this->json(array_map(fn(Ticket $t) => $t->toArray(), $tickets));
    }

       //create new Tikcte
    #[Route('/tickets', name: 'queue_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $visitType = in_array($data['visitType'] ?? '', ['Consultation', 'Contrôle'], true)
            ? $data['visitType']
            : 'Consultation';

        $nextNumber = $this->repo->countTodayTickets() + 1;
        $ticketNumber = sprintf('A-%03d', $nextNumber);
        $fakePatient = sprintf('Patient Test %d', $nextNumber);

        $ticket = new Ticket($ticketNumber, $fakePatient, $visitType);
        $this->em->persist($ticket);
        $this->em->flush();

        $payload = $ticket->toArray();
        $this->publishTicketUpdate($payload);

        return $this->json($payload, JsonResponse::HTTP_CREATED);
    }

    //appeler suivant ticket

    #[Route('/call-next', name: 'queue_call_next', methods: ['POST'])]
    public function callNext(): JsonResponse
    {
        $completedPayloads = [];
        $calledPayload = null;

         foreach ($this->repo->findCurrentlyCalled() as $currentTicket) {
            $currentTicket->setStatus('DONE');
            $completedPayloads[] = $currentTicket->toArray();
        }

         $nextTicket = $this->repo->findNextWaiting();
        if ($nextTicket !== null) {
            $nextTicket->setStatus('CALLED');
            $calledPayload = $nextTicket->toArray();
        }

        $this->em->flush();

         foreach ($completedPayloads as $payload) {
            $this->publishTicketUpdate($payload);
        }
        if ($calledPayload !== null) {
            $this->publishTicketUpdate($calledPayload);
        }

        return $this->json([
            'called' => $calledPayload,
            'completed' => $completedPayloads,
        ]);
    }

    //call mercure to update the ticket status in real time
    private function publishTicketUpdate(array $payload): void
    {
        try {
            $update = new Update(self::MERCURE_TOPIC, json_encode($payload));
            $this->hub->publish($update);
        } catch (\Throwable $e) {

        }
    }
}