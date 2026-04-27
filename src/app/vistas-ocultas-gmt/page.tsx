'use client'
import React, { useEffect, useState } from 'react';
import { db, auth } from '@/app/firebase';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { Container, Table, Badge, Card } from 'react-bootstrap';
import 'bootstrap/dist/css/bootstrap.min.css';

export default function StatsPage() {
    const [onlineUsers, setOnlineUsers] = useState<Record<string, number>[]>([]);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        signInAnonymously(auth).then(() => {
            setIsAuthenticated(true);
        }).catch(err => console.error("Auth error:", err));
    }, []);

    useEffect(() => {
        if (!isAuthenticated) return;

        // Consider "online" those seen in the last 2 minutes
        const twoMinutesAgo = new Timestamp(Math.floor(Date.now() / 1000) - 120, 0);
        const q = query(
            collection(db, 'presence'),
            where('lastSeen', '>=', twoMinutesAgo)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const users = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setOnlineUsers(users);
        }, (error) => {
            console.error("Snapshot error:", error);
        });

        return () => unsubscribe();
    }, [isAuthenticated]);

    return (
        <Container className="mt-5">
            <Card className="shadow">
                <Card.Header className="bg-dark text-white d-flex justify-content-between align-items-center">
                    <h2 className="mb-0">Panel de Estadísticas Oculto</h2>
                    <Badge bg="success" pill style={{ fontSize: '1.2rem' }}>
                        {onlineUsers.length} Online
                    </Badge>
                </Card.Header>
                <Card.Body>
                    <p className="text-muted">Mostrando usuarios activos en los últimos 2 minutos.</p>
                    <Table striped bordered hover responsive>
                        <thead>
                            <tr>
                                <th>ID de Usuario</th>
                                <th>Última vez visto</th>
                                <th>Dispositivo / User Agent</th>
                            </tr>
                        </thead>
                        <tbody>
                            {onlineUsers.map(user => (
                                <tr key={user.id}>
                                    <td><small className="text-monospace">{user.id}</small></td>
                                    <td>
                                        {user.lastSeen?.toDate ?
                                            user.lastSeen.toDate().toLocaleString() :
                                            'En línea ahora'}
                                    </td>
                                    <td>
                                        <small style={{ fontSize: '0.8rem', display: 'block', maxWidth: '400px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {user.userAgent || 'N/A'}
                                        </small>
                                    </td>
                                </tr>
                            ))}
                            {onlineUsers.length === 0 && (
                                <tr>
                                    <td colSpan={3} className="text-center">No hay usuarios activos detectados.</td>
                                </tr>
                            )}
                        </tbody>
                    </Table>
                </Card.Body>
                <Card.Footer className="text-center text-muted">
                    <small>GMT - Sistema de Monitoreo en Tiempo Real</small>
                </Card.Footer>
            </Card>
        </Container>
    );
}
