import * as dgram from 'dgram';

import { AnswersParser, HeaderParser, QuestionsParser } from './parser';
import type { DNSAnswer, DNSQuestion } from './types';

const args = process.argv.slice(2);

const [, resolverAddr] = args;

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log('Logs from your program will appear here!');

// Uncomment this block to pass the first stage
const udpSocket = dgram.createSocket('udp4');
udpSocket.bind(2053, '127.0.0.1');

udpSocket.on('message', async (data, remoteAddr) => {
	try {
		console.log(
			`Received data from ${remoteAddr.address}:${remoteAddr.port}`
		);
		const headerParser = new HeaderParser(data);
		const questionsParser = new QuestionsParser(data);
		const answersParser = new AnswersParser(data);

		const { ID, OPCODE, RD } = headerParser.decode().data;
		let questions: DNSQuestion[];
		let answers: DNSAnswer[];

		if (resolverAddr) {
			const [address, port] = resolverAddr.split(':');
			({ questions, answers } = await handleForward(
				data,
				+port,
				address
			));
		} else {
			questions = questionsParser.decode().data;
			answers = questions.map((question) => {
				return { ...question, ttl: 60, length: 4, data: '8.8.8.8' };
			});
		}

		const messageHeader = headerParser.encode({
			ID,
			QR: 1,
			OPCODE,
			AA: 0,
			TC: 0,
			RD,
			RA: 0,
			Z: 0,
			RCODE: OPCODE === 0 ? 0 : 4,
			QDCOUNT: questions.length,
			ANCOUNT: answers.length,
			NSCOUNT: 0,
			ARCOUNT: 0
		});
		const messageQuestions = questionsParser.encode(questions);
		const messageAnswers = answersParser.encode(answers);
		const response = Buffer.concat([
			messageHeader,
			messageQuestions,
			messageAnswers
		]);

		udpSocket.send(response, remoteAddr.port, remoteAddr.address);
	} catch (e) {
		console.log(`Error sending data: ${e}`);
	}
});

const handleForward = async (data: Buffer, port: number, address: string) => {
	const socket = dgram.createSocket('udp4');

	const headerParser = new HeaderParser(data);
	const questionsParser = new QuestionsParser(data);
	const header = headerParser.decode().data;
	const questions = questionsParser.decode().data;

	const promises = questions.map(() => {
		return new Promise<[DNSQuestion[], DNSAnswer[]]>((resolve, reject) => {
			socket.on('message', (msg) => {
				const questionsParser = new QuestionsParser(msg);
				const answersParser = new AnswersParser(msg);
				const questions = questionsParser.decode().data;
				const answers = answersParser.decode().data;

				resolve([questions, answers]);
			});
		});
	});
	for (const question of questions) {
		const messageHeader = headerParser.encode({ ...header, QDCOUNT: 1 });
		const messageQuestions = questionsParser.encode([question]);
		const response = Buffer.concat([messageHeader, messageQuestions]);

		socket.send(response, port, address);
	}

	const response = await Promise.all(promises);
	return {
		questions: response.map(([questions]) => questions).flat(),
		answers: response.map(([, answers]) => answers).flat()
	};
};
