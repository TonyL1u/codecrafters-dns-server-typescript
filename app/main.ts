import * as dgram from 'dgram';

import { DNSMessage } from './dns-message';
import { RRClassEnum, RRTypeEnum } from './types';

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log('Logs from your program will appear here!');

// Uncomment this block to pass the first stage
//
const udpSocket: dgram.Socket = dgram.createSocket('udp4');
udpSocket.bind(2053, '127.0.0.1');

udpSocket.on('message', (data: Buffer, remoteAddr: dgram.RemoteInfo) => {
	try {
		console.log(
			`Received data from ${remoteAddr.address}:${remoteAddr.port}`
		);
		const message = new DNSMessage({
			header: {
				ID: 1234,
				QR: 1,
				OPCODE: 0,
				AA: 0,
				TC: 0,
				RD: 0,
				RA: 0,
				Z: 0,
				RCODE: 0,
				QDCOUNT: 1,
				ANCOUNT: 1,
				NSCOUNT: 0,
				ARCOUNT: 0
			},
			questions: [
				{
					name: 'codecrafters.io',
					type: RRTypeEnum.A,
					class: RRClassEnum.IN
				}
			],
			answers: [
				{
					name: 'codecrafters.io',
					type: RRTypeEnum.A,
					class: RRClassEnum.IN,
					ttl: 60,
					length: 4,
					data: '8.8.8.8'
				}
			]
		});
		const response = message.toBuffer();

		udpSocket.send(response, remoteAddr.port, remoteAddr.address);
	} catch (e) {
		console.log(`Error sending data: ${e}`);
	}
});
